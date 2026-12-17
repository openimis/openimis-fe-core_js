import { baseApiUrl, logout } from "../actions";
import { SAML_LOGOUT_PATH } from "../constants";
import GetIconComponent from "./icons";
import React from "react";
import { clearExpiredSession } from "./api";
import { clearLocalStorage } from "./useLocalStorage";

export const ensureArray = (maybeArray) => {
  if (Array.isArray(maybeArray)) {
    return maybeArray;
  } else if (maybeArray !== null && maybeArray !== undefined) {
    return [maybeArray];
  } else {
    return [];
  }
};

export function getMenuText(text, intl) {
  if (React.isValidElement(text)) {
    return text;
  }
  if (text) {
    const [module, ...rest] = text.split(".");
    const message = rest.join(".").trim() || text;
    const fallback = intl.formatMessage({ module: module, id: message, defaultMessage: text });
    return intl.formatMessage({ id: text, defaultMessage: fallback });
  }
}

export function GetRightsFromId(conf, routes, id) {
  return conf || routes[id]?.rights;
}

export function GetTextFromId(conf, routes, id) {
  return conf || routes[id]?.text;
}

export function GetRouteFromId(conf, routes, id) {
  return conf || routes[id]?.path;
}

export function GetIconFromId(conf, routes, id) {
  return conf || routes[id]?.icon;
}

// Which main menu a wide screen gets, read from `theme.menu.variant` (which the app theme fills
// from the backend `fe-core` config):
//   appbar (alias "top")  - horizontal menu in the AppBar
//   drawer (alias "left") - permanent sidebar down the left edge
// A narrow screen gets neither: below `theme.layout.menuDrawerBreakpoint` the layout is always the
// hamburger + overlay drawer, whatever the variant says, because neither wide layout fits there.
export const MENU_VARIANTS = ["appbar", "drawer"];
export const MENU_VARIANT_ALIASES = { top: "appbar", left: "drawer" };
export const DEFAULT_MENU_VARIANT = "appbar";

// `menuLeft` was the boolean that predated the variant. A deployment that still sets it in its
// backend config keeps its sidebar: it wins over a theme left at the default, which is what an
// app theme older than the variant reports.
export function resolveMenuVariant(themeVariant, legacyMenuLeft = false) {
  const normalized = typeof themeVariant === "string" ? themeVariant.trim().toLowerCase() : undefined;
  const aliased = MENU_VARIANT_ALIASES[normalized] || normalized;
  if (normalized && !MENU_VARIANTS.includes(aliased)) {
    console.warn(
      `Unknown theme.menu.variant "${themeVariant}", falling back to "${DEFAULT_MENU_VARIANT}". ` +
        `Expected one of: ${MENU_VARIANTS.concat(Object.keys(MENU_VARIANT_ALIASES)).join(", ")}.`,
    );
  }
  const variant = MENU_VARIANTS.includes(aliased) ? aliased : DEFAULT_MENU_VARIANT;
  return legacyMenuLeft && variant === DEFAULT_MENU_VARIANT ? "drawer" : variant;
}

export const MENU_GROUP_TYPE = "group";

// Children of a group entry. `entries` is the canonical shape; `children` is
// accepted as a compatibility alias so consumers (e.g. fe-ledger) can nest a
// submenu without migrating to the group shape. Children may also be given as a
// function of modulesManager, like a top-level menu entry, so a module can hide
// a whole submenu by configuration (feature 37855).
const isMenuGroupChildren = (value) => Array.isArray(value) || typeof value === "function";

export function getMenuGroupChildren(entry) {
  if (typeof entry !== "object" || entry === null) return undefined;
  if (isMenuGroupChildren(entry.entries)) return entry.entries;
  if (isMenuGroupChildren(entry.children)) return entry.children;
  return undefined;
}

// A group is an intermediate level between a main menu and its leaves: it has
// children but no route of its own. Either flag it with type: "group" or simply
// nest an `entries` (or `children`) array in it.
export function isMenuGroup(entry) {
  return (
    typeof entry === "object" &&
    entry !== null &&
    !entry.route &&
    (entry.type === MENU_GROUP_TYPE || getMenuGroupChildren(entry) !== undefined)
  );
}

// Walks groups to collect the leaves only (route-bearing entries). When a
// modulesManager is given, groups whose children are defined as a function are
// resolved first, so the active menu detection still sees their leaves.
export function flattenMenuLeaves(entries, modulesManager = null) {
  return resolveMenuEntries(entries, modulesManager).reduce(
    (leaves, entry) =>
      leaves.concat(isMenuGroup(entry) ? flattenMenuLeaves(getMenuGroupChildren(entry), modulesManager) : [entry]),
    [],
  );
}

function matchesRights(entryRights, rightsSet) {
  return !entryRights || ensureArray(entryRights).some((er) => rightsSet.has(String(er)));
}

const byPosition = (a, b) => (a.position || 99) - (b.position || 99);

// Resolves a route-bearing entry: icon string → component, i18n text, and full path.
function prepareRouteEntry(entry, routes, intl) {
  const routeRef = entry.route || entry.id;
  return {
    ...entry,
    icon: GetIconComponent(GetIconFromId(entry.icon, routes, routeRef)),
    text: getMenuText(GetTextFromId(entry.text, routes, routeRef), intl),
    route: "/" + GetRouteFromId(entry.route, routes, entry.id),
  };
}

// Prepares a menu level. Groups are kept as { type, entries } nodes and may be
// nested at any depth; their children are filtered/prepared recursively.
// Menu entries may be provided directly or as a function of modulesManager
// (so a module can make entries conditional on config, e.g. the hide flag used
// by feature 37855). Resolve such functions before filtering/preparing.
function resolveMenuEntries(entries, modulesManager = null) {
  return ensureArray(entries).flatMap((entry) => {
    if (typeof entry !== "function") {
      return [entry];
    }
    // Without modulesManager a function entry cannot be resolved: warn instead
    // of dropping the corresponding menu silently.
    if (!modulesManager) {
      console.warn("ignoring a function menu entry: prepareMenuEntries/prepareAppBarIcons need modulesManager to resolve it");
      return [];
    }
    return ensureArray(entry(modulesManager));
  });
}

function prepareMenuLevel(rightsSet, intl, entries, routes, modulesManager = null) {
  const prepared = [];

  resolveMenuEntries(entries, modulesManager).forEach((entry) => {
    // Generic hide flag: entries can opt out at render time (feature 37855).
    if (entry.hide === true) return;

    if (isMenuGroup(entry)) {
      const children = prepareMenuLevel(rightsSet, intl, getMenuGroupChildren(entry), routes, modulesManager);
      if (!children.length) return;
      if (!matchesRights(entry.rights, rightsSet)) return;
      // Unlike leaves, a group without icon must not fall back to the default
      // icon (nor warn), so only declared icons are resolved.
      const iconRef = GetIconFromId(entry.icon, routes, entry.id);
      const group = {
        ...entry,
        type: MENU_GROUP_TYPE,
        icon: iconRef ? GetIconComponent(iconRef) : undefined,
        text: getMenuText(GetTextFromId(entry.text, routes, entry.id), intl),
        entries: children,
      };
      // Normalise to the canonical shape: the alias is an input-only concern.
      delete group.children;
      prepared.push(group);
      return;
    }

    const routeRef = entry.route || entry.id;
    if (routeRef === undefined) return;
    if (!matchesRights(GetRightsFromId(entry.rights, routes, routeRef), rightsSet)) return;
    prepared.push(prepareRouteEntry(entry, routes, intl));
  });

  // Sort by position (default 99 if missing; stable for duplicates)
  prepared.sort(byPosition);

  return prepared;
}

// Turns the prepared entries into a flat render list: a titled separator opens
// each group and a plain separator closes it, unless the group is last or
// immediately followed by another group. Nested groups are expanded the same
// way, so a group is never emitted as a routeless leaf. Kept for backward
// compatibility of the public API: MainMenuContribution renders groups as
// submenus.
export function buildMenuItems(entries, keyPrefix = "") {
  const items = [];
  const list = ensureArray(entries);

  list.forEach((entry, idx) => {
    // index-suffixed so duplicated ids cannot collide as React keys
    const key = `${keyPrefix}${entry.id || entry.route || "item"}_${idx}`;
    if (!isMenuGroup(entry)) {
      items.push({ kind: "entry", entry, key });
      return;
    }
    items.push({ kind: "groupHeader", text: entry.text, key: `${key}_groupHeader` });
    items.push(...buildMenuItems(getMenuGroupChildren(entry), `${key}_`));

    const next = list[idx + 1];
    if (next && !isMenuGroup(next)) {
      items.push({ kind: "groupFooter", key: `${key}_groupFooter` });
    }
  });

  return items;
}

export function prepareMenuEntries(rights, intl, entries, routes, modulesManager = null) {
  const rightsSet = new Set(ensureArray(rights).map((r) => String(r)));
  return prepareMenuLevel(rightsSet, intl, entries, routes, modulesManager);
}

// Prepares the `core.AppBarIcons` entries for the top-right area. Unlike the main
// menu, an entry here may be:
//   - a single icon → route:           { icon, route|id, text }        (rendered as AppBarIconButton)
//   - a dropdown:                       { icon, text, entries: [...] }  (rendered as AppBarMenu)
// and a dropdown's sub-items may be a link ({ route|id, icon, text }),
// { type: "divider" }, { type: "label", text }, or { type: "language" } (built-in
// language switcher). Rights filtering applies to links and to a dropdown's own
// rights; divider/label/language always pass.
export function prepareAppBarIcons(rights, intl, entries, routes, modulesManager = null) {
  const rightsSet = new Set(ensureArray(rights).map(String));

  const prepareItem = (entry) => {
    // Generic hide flag, as for the main menu entries (feature 37855).
    if (entry.hide === true) return null;
    // kind-items carry no route and are rendered specially by AppBarMenu
    if (entry.type === "divider") return { position: entry.position, type: "divider" };
    if (entry.type === "impersonation") return { position: entry.position, type: "impersonation" };
    if (entry.type === "language" || entry.type === "label") {
      return { position: entry.position, type: entry.type, text: getMenuText(entry.text, intl) };
    }

    // dropdown: has children, no route of its own
    if (isMenuGroupChildren(entry.entries) && !entry.route) {
      if (!matchesRights(entry.rights, rightsSet)) return null;
      const children = resolveMenuEntries(entry.entries, modulesManager).map(prepareItem).filter(Boolean).sort(byPosition);
      if (!children.length) return null;
      return {
        position: entry.position,
        type: "menu",
        icon: GetIconComponent(GetIconFromId(entry.icon, routes, entry.id)),
        text: getMenuText(GetTextFromId(entry.text, routes, entry.id), intl),
        entries: children,
      };
    }

    // leaf link → route
    const routeRef = entry.route || entry.id;
    if (routeRef === undefined || !matchesRights(GetRightsFromId(entry.rights, routes, routeRef), rightsSet)) return null;
    return { ...prepareRouteEntry(entry, routes, intl), type: "link" };
  };

  return resolveMenuEntries(entries, modulesManager).map(prepareItem).filter(Boolean).sort(byPosition);
}

// Whether the standalone LanguageQuickPicker should render, given the
// `languageQuickPicker` config and the already-prepared app-bar entries.
// "auto" (or any non-boolean) defers to the app bar: the picker is dropped only
// when a dropdown already offers language, so the switcher is never duplicated.
// A boolean forces the picker on or off regardless.
export function shouldShowLanguageQuickPicker(setting, preparedIcons = []) {
  if (typeof setting === "boolean") return setting;
  return !ensureArray(preparedIcons).some(
    (icon) => icon?.type === "language" || ensureArray(icon?.entries).some((e) => e?.type === "language"),
  );
}

/**
 * Split the role and its rights into what the Role page compares to detect a change.
 * The rights of a role sit in two bags, told apart by `RoleRight.uba`: the global one
 * and the one only granted through a UserBusinessAccess link (see `docs/rights.md`).
 */
export const prepareForComparison = (stateRole, propsRole, roleRights) => {
  const tempStateRole = { ...stateRole };
  delete tempStateRole.roleRights;
  delete tempStateRole.ubaRoleRights;

  const tempPropsRole = { ...propsRole, isSystem: !!propsRole?.isSystem };

  const rightIdsOfBag = (uba) => roleRights?.filter((right) => !!right?.uba === uba).map((right) => right?.rightId);

  return {
    stateRole: tempStateRole,
    propsRole: tempPropsRole,
    convertedRoleRights: rightIdsOfBag(false) || [],
    convertedUbaRoleRights: rightIdsOfBag(true) || [],
  };
};

export function getTimeDifferenceInDays(_firstDate, _secondDate) {
  let firstDate = new Date(_firstDate);
  let secondDate = new Date(_secondDate);
  const timeDelta = firstDate.getTime() - secondDate.getTime();
  const timeInDays = Math.ceil(timeDelta / (1000 * 60 * 60 * 24));

  return timeInDays;
}

export function getTimeDifferenceInDaysFromToday(dateToCheck) {
  const currentDate = new Date();
  return getTimeDifferenceInDays(dateToCheck, currentDate);
}

export const getPublicUrl = () => {
  const publicUrl = process.env.PUBLIC_URL || "";
  if (!publicUrl || publicUrl === "/") {
    return "";
  }
  return publicUrl.startsWith("/") ? publicUrl : `/${publicUrl}`;
};

const UNAUTHENTICATED_ROUTES = ["login", "forgot_password", "set_password", "logout"];

export const isUnauthenticatedRoute = () => {
  if (typeof window === "undefined") {
    return false;
  }

  const publicUrl = getPublicUrl();
  const { pathname } = window.location;

  return UNAUTHENTICATED_ROUTES.some((route) => {
    const fullPath = `${publicUrl}/${route}`.replace(/\/{2,}/g, "/");
    return pathname === fullPath || pathname.endsWith(`/${route}`);
  });
};

export const redirectToLogin = async () => {
  await clearExpiredSession();

  if (isUnauthenticatedRoute()) {
    return;
  }

  const publicUrl = getPublicUrl();
  const loginPath = `${publicUrl}/login`.replace(/\/{2,}/g, "/");
  window.location.replace(loginPath);
};

export const handleBootLogout = () => {
  const publicUrl = getPublicUrl();
  const logoutPath = `${publicUrl}/logout`.replace(/\/{2,}/g, "/") || "/logout";
  const { pathname } = window.location;

  if (pathname === logoutPath || pathname.endsWith("/logout")) {
    redirectToLogin();
    return true;
  }

  return false;
};

/**
 * Logs out, then wipes the local storage.
 *
 * The order matters: the request headers fall back on the stored csrfToken when
 * the csrftoken cookie is unreadable, so clearing storage first would strip the
 * logout request of its own CSRF token. Storage is wiped in `finally` so a
 * failing request still leaves nothing behind.
 *
 * Resolves to true when the server confirmed the logout.
 */
export const onLogout = async (dispatch) => {
  try {
    return await dispatch(logout());
  } finally {
    clearLocalStorage();
  }
};

export const redirectToSamlLogout = (e) => {
  // Called both as a link handler and directly from the logout route.
  e?.preventDefault();
  clearLocalStorage();
  const redirectToURL = new URL(`${window.location.origin}${baseApiUrl}${SAML_LOGOUT_PATH}`);

  window.location.href = redirectToURL.href;
};

export const getLanguageNameByCode = (languages, languageCode) => {
  return languages.find((language) => language.code === languageCode)?.name;
};

export function isEmptyObject(obj) {
  return Object.keys(obj).length === 0;
}

export function getDecimalPlaces(value) {
  if (value == null || Number.isNaN(Number(value))) return 0;

  const str = typeof value === "string" && value.includes(".") ? value.trim() : String(Number(value));
  if (!str.includes(".")) return 0;
  return str.split(".")[1]?.length || 0;
}

export function parseLocalizedNumber(raw, locale = "en") {
  if (raw == null || raw === "") return NaN;

  const parts = new Intl.NumberFormat(locale).formatToParts(1234567.89);
  const groupSeparator = parts.find((part) => part.type === "group")?.value ?? "";
  const decimalSeparator = parts.find((part) => part.type === "decimal")?.value ?? ".";

  let normalized = String(raw).replace(/\s/g, "");
  if (groupSeparator) {
    normalized = normalized.split(groupSeparator).join("");
  }
  if (decimalSeparator !== ".") {
    const lastDecimalIndex = normalized.lastIndexOf(decimalSeparator);
    if (lastDecimalIndex !== -1) {
      normalized =
        normalized.slice(0, lastDecimalIndex) + "." + normalized.slice(lastDecimalIndex + decimalSeparator.length);
    }
  }
  return parseFloat(normalized);
}

export function menuEntryMatchesLocationPath(entry, routes = null) {
  if (typeof entry !== "object" || entry === null) return false;
  const pathname = typeof window !== "undefined" && window.location ? window.location.pathname : "";
  let route = entry.route;
  if (!route && routes && entry.id) {
    route = GetRouteFromId(null, routes, entry.id);
  }
  if (!route) return false;
  if (!route.startsWith("/")) {
    route = "/" + route;
  }
  const publicUrl = getPublicUrl();
  const effective = `${publicUrl}${route}`.replace(/\/{2,}/g, "/");
  const pathOnly = pathname.split(/[?#]/)[0];
  return pathOnly === effective || pathOnly.startsWith(effective + "/");
}
