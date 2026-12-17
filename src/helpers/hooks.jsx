import { useModulesManager } from "./modules";
import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { useSelector, useDispatch } from "react-redux";
import { businessObjectReferenceKey, formatBusinessObjectsQuery, parseBusinessObjectsResult } from "./business-objects";
import {
  getUserBusinessAccessesOf,
  getUserRights,
  hasAnyPerms,
  hasAnyPermsInRange,
  hasBusinessAccess,
  hasPerms,
  hasPermsAnywhere,
  hasUserLinkType,
  selectCurrentUser,
} from "./rights";
import { refreshAuthToken, login, logout, initialize, graphqlWithVariables, graphqlMutation, mutationErrorText } from "../actions";
import _ from "lodash";

const MUTATION_RESULT_FIELDS = ["internalId", "status", "success", "error", "message", "metadata"];

/**
 * Adds the mutation result fields the journal needs to a caller-provided operation, right after the
 * internalId it already selects. Fields the caller already asked for are left alone.
 *
 * Selecting internalId is the opt-in: only an OpenIMISMutation payload carries these fields, and
 * every caller of one selects it. A plain ClientIDMutation (changePassword, resetPassword,
 * setPassword) has none of them, and the server answers 400 to an operation asking for one, so an
 * operation that does not select internalId is returned untouched.
 */
export const enrichMutationOperation = (operation) => {
  if (typeof operation !== "string") return operation;
  const anchor = /\binternalId\b/;
  const match = anchor.exec(operation);
  if (!match) return operation;
  const missing = MUTATION_RESULT_FIELDS.filter((field) => !new RegExp(`\\b${field}\\b`).test(operation));
  if (!missing.length) return operation;
  const insertAt = match.index + match[0].length;
  return `${operation.slice(0, insertAt)}\n        ${missing.join("\n        ")}${operation.slice(insertAt)}`;
};

export const useDebounceCb = (cb, duration = 0) => {
  const [payload, setPayload] = useState();
  const [enabled, setEnabled] = useState(false);
  const timeoutRef = useRef();
  useEffect(() => {
    if (enabled) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = setTimeout(() => cb(...payload), duration);
    }

    return () => clearTimeout(timeoutRef.current);
  }, [payload]);

  return (...args) => {
    setEnabled(true);
    setPayload(args);
  };
};

// Ref: https://usehooks.com/usePrevious/
export const usePrevious = (value) => {
  // The ref object is a generic container whose current property is mutable ...
  // ... and can hold any value, similar to an instance property on a class
  const ref = useRef();

  // Store current value in ref
  useEffect(() => {
    ref.current = value;
  }, [value]); // Only re-run if value changes

  // Return previous value (happens before update in useEffect above)
  return ref.current;
};

const DEFAULT_CONFIG = {
  type: "GRAPHQL_QUERY",
  skip: false,
  keepStale: false,
};

export const useGraphqlQuery = (operation, variables, config = {}) => {
  config = {
    ...DEFAULT_CONFIG,
    ...config,
  };
  const dispatch = useDispatch();
  const [queryState, setQueryState] = useState({ isLoading: !config.skip, data: null, error: null });
  const [isMounted, setMounted] = useState(false);
  const prevVariables = usePrevious(variables ?? {});
  const prevOperation = usePrevious(operation);
  // An explicit "fetch again" from the caller. The comparison below is what
  // keeps a re-render from re-querying, but it also swallows a deliberate
  // action - pressing Search without editing a filter, or refreshing a list -
  // because the variables are deep-equal. Searcher passes its fetch token for
  // this; any caller can pass anything that changes per request.
  const prevRefreshKey = usePrevious(config.refreshKey);
  // Answers can come back in another order than the requests went out (a picker queries
  // when it opens, then for what is typed): only the latest request may set the state.
  const latestRequest = useRef(0);

  async function fetchQuery() {
    const request = ++latestRequest.current;
    try {
      setQueryState({ isLoading: true, data: config.keepStale ? queryState.data : null, error: null });
      const action = await dispatch(graphqlWithVariables(operation, variables, config.type, { operation, variables }));
      if (request !== latestRequest.current) return;
      if (action.error) {
        setQueryState({ error: action.payload, isLoading: false, data: null });
      } else {
        setQueryState({ error: null, isLoading: false, data: action.payload.data });
      }
    } catch (error) {
      if (request !== latestRequest.current) return;
      setQueryState({ error, isLoading: false, data: null });
    }
  }

  useEffect(() => {
    if (!isMounted) return;
    if (
      operation !== prevOperation ||
      !_.isEqual(variables, prevVariables) ||
      (config.refreshKey !== undefined && config.refreshKey !== prevRefreshKey)
    ) {
      fetchQuery();
    }
  }, [operation, variables, config.refreshKey]);

  useEffect(() => {
    if (!config.skip) {
      fetchQuery();
    }
    setMounted(true);
  }, []);
  return {
    ...queryState,
    refetch: fetchQuery,
  };
};

const DEFAULT_GRAPHQL_MUTATION_CONFIG = {
  wait: true,
};
export const useGraphqlMutation = (operation, config) => {
  config = { ...DEFAULT_GRAPHQL_MUTATION_CONFIG, ...config };
  const dispatch = useDispatch();
  const [state, setState] = useState({ isLoading: false, error: null });

  function mutate(input) {
    if (state.isLoading) {
      console.warn("A mutation is already in progress");
      return;
    }
    setState({ isLoading: true, error: null });
    return (async () => {
      try {
        const variables = {
          input,
        };
        const enrichedOperation = enrichMutationOperation(operation);
        const result = await dispatch(
          graphqlMutation(
            enrichedOperation,
            variables,
            config.type,
            // clientMutationLabel is what the journal shows for the entry.
            { operation: enrichedOperation, input, clientMutationLabel: config.clientMutationLabel },
            config.wait,
          ),
        );

        // A mutation the server refused (GraphQL error, HTTP error) yields no data: graphqlMutation
        // has journalled the refusal, and the caller must not take it for a success. Only for the
        // operations without internalId (the ClientIDMutation ones, whose callers read the result):
        // the OpenIMISMutation callers await mutate() without a catch and still resolve as before.
        if (result === undefined && !/\binternalId\b/.test(operation)) {
          throw new Error("The mutation did not return a result");
        }

        // Handle graphql errors
        const error = result?.error ? mutationErrorText(result.error) : "";

        if (error) {
          throw new Error(error);
        }

        setState({ isLoading: false, error: null });
        return config.onSuccess ? config.onSuccess(result) : result;
      } catch (err) {
        setState({
          isLoading: false,
          error: err,
        });
        throw config.onError ? config.onError(err) : err;
      }
    })();
  }

  return {
    isLoading: state.isLoading,
    error: state.error,
    mutate,
  };
};

export const useAuthentication = () => {
  const dispatch = useDispatch();
  const user = useSelector((state) => state.core.user);
  const isInitialized = useSelector((state) => state.core.isInitialized);
  const error = useSelector((state) => state.core.authError);
  const refresh = async () => {
    await dispatch(refreshAuthToken());
  };

  return {
    user,
    error,
    isAuthenticated: Boolean(user),
    isInitialized,
    initialize: () => dispatch(initialize()),
    login: (credentials) => dispatch(login(credentials)),
    refresh,
    logout: () => dispatch(logout()),
  };
};

export const useUserQuery = () => {
  const modulesManager = useModulesManager();
  const { data, isLoading } = useGraphqlQuery(`
    query useUserQuery {
      user {
        healthFacility ${modulesManager.getProjection("location.HealthFacilityPicker.projection")}
        id
        username
        rights
        email
        lastName
        otherNames
        phone
        iUser {
          id
          uuid
          language {
            code
            name
          }
        }
        claimAdmin {
          id
          code
          uuid
        }
        officer {
          id
          uuid
          code
          dob
          address
          location {
            id
            uuid
            code
            name
            parent {
              id
              uuid
              code
              name
            }
          }
        }
      }
    }
  `);
  return { user: data?.user, isLoading };
};

const NO_BUSINESS_OBJECT_QUERY = "query BusinessObjects { __typename }";

/**
 * Names the objects behind `references`, a list of `{ model, objectId }`: one batched
 * query, an aliased relay `node` per reference with the projection its type registered
 * in the business object registry. Returns `{ objects, isLoading, error }`, `objects`
 * being keyed by `businessObjectReferenceKey(model, objectId)`.
 *
 * Meant for a screen holding stored references - the business accesses of a user, an
 * audit trail - which know a content type and an id but not the object.
 */
export const useBusinessObjects = (references) => {
  const modulesManager = useModulesManager();
  const referencesKey = JSON.stringify(references ?? []);
  const composed = useMemo(
    () => formatBusinessObjectsQuery(references ?? [], modulesManager),
    [referencesKey, modulesManager],
  );
  const { data, isLoading, error } = useGraphqlQuery(composed?.query ?? NO_BUSINESS_OBJECT_QUERY, undefined, {
    skip: !composed,
    keepStale: true,
  });
  const objects = useMemo(
    () => (composed ? parseBusinessObjectsResult(data, composed.aliases) : {}),
    [data, composed],
  );
  return { objects, isLoading: !!composed && isLoading, error };
};

/** One object of `model` named by its stored identifier, or null. */
export const useBusinessObject = (model, objectId) => {
  const references = model && objectId ? [{ model, objectId }] : [];
  const { objects, isLoading, error } = useBusinessObjects(references);
  return { object: objects[businessObjectReferenceKey(model, objectId)] ?? null, isLoading, error };
};

/*
 * Rights: the reactive counterparts of the `helpers/rights.js` checks, re-rendering
 * the component when the current user changes. See `docs/rights.md`.
 */

/** The current user, straight from the store. */
export const useCurrentUser = () => useSelector(selectCurrentUser);

/** The rights of the current user (the global bag), re-rendering when they change. */
export const useRights = () => {
  const user = useCurrentUser();
  return useMemo(() => getUserRights(user), [user]);
};

/** Reactive `hasPerms`: does the current user hold every right of `perms` ? */
export const useHasPerms = (perms, options = {}) => {
  const user = useCurrentUser();
  return hasPerms(perms, { user, ...options });
};

/** Reactive `hasPermsAnywhere`: the navigation level check. */
export const useHasPermsAnywhere = (perms, options = {}) => {
  const user = useCurrentUser();
  return hasPermsAnywhere(perms, { user, ...options });
};

/** Reactive `hasAnyPerms`. */
export const useHasAnyPerms = (perms, options = {}) => {
  const user = useCurrentUser();
  return hasAnyPerms(perms, { user, ...options });
};

/** The links the current user holds under `linkTypes`, all of them when none is given. */
export const useUserBusinessAccesses = (linkTypes) => {
  const user = useCurrentUser();
  const demanded = JSON.stringify(linkTypes ?? null);
  return useMemo(() => getUserBusinessAccessesOf(user, linkTypes), [user, demanded]);
};

/** Reactive `hasUserLinkType`: does the current user hold one of those credentials ? */
export const useHasUserLinkType = (linkTypes) => {
  const user = useCurrentUser();
  return hasUserLinkType(user, linkTypes);
};

/**
 * Reactive `hasBusinessAccess`: does the current user hold a link on that object,
 * under one of the credentials the map demands ? Says nothing about the rights.
 */
export const useHasBusinessAccess = (accessRequirements, options = {}) => {
  const user = useCurrentUser();
  return hasBusinessAccess(accessRequirements, { user, ...options });
};

/** Reactive `hasAnyPermsInRange`. */
export const useHasAnyPermsInRange = (from, to, options = {}) => {
  const user = useCurrentUser();
  return hasAnyPermsInRange(from, to, { user, ...options });
};

export const useBoolean = (defaultValue = false) => {
  const [bool, setBool] = useState(defaultValue);

  const toggle = useCallback(() => setBool(!bool), [bool]);
  const on = useCallback(() => setBool(true), []);
  const off = useCallback(() => setBool(false), []);

  return [bool, { toggle, on, off }];
};
