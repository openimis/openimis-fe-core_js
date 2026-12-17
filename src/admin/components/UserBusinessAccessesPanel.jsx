import React, { useMemo, useState } from "react";
import { useDispatch } from "react-redux";
import {
  Button,
  Grid,
  IconButton,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from "@mui/material";
import { styled } from "@mui/material/styles";

import {
  BusinessObjectPicker,
  businessObjectReferenceKey,
  coreConfirm,
  decodeId,
  getBusinessObjectModels,
  GetIconComponent,
  hasPerms,
  parseData,
  ProgressOrError,
  SelectInput,
  useBusinessObjects,
  useGraphqlMutation,
  useGraphqlQuery,
  useTranslations,
  useUbaLinkTypes,
  withModulesManager,
} from "@openimis/fe-core";
import {
  RIGHT_USER_BUSINESS_ACCESS_CREATE,
  RIGHT_USER_BUSINESS_ACCESS_DELETE,
  RIGHT_USER_BUSINESS_ACCESS_SEARCH,
} from "../constants";

const AddIcon = GetIconComponent("Add");
const DeleteIcon = GetIconComponent("Delete");

const StyledPaper = styled(Paper)(({ theme }) => ({
  ...(theme.paper?.paper ?? {}),
  "& .title": theme.paper?.title ?? {},
  "& .hint": { color: theme.palette.text.secondary },
  "& .header": theme.table?.header ?? {},
  "& .actionCell": { width: 60 },
  "& .footer": { marginInline: 16, marginBlock: 12 },
}));

// a uuid, as decodeId gives back the core User id: anything else is not inlined in a query
const UUID_PATTERN = /^[0-9a-f-]{32,36}$/i;

const linksQuery = (userId) => `
  query UserBusinessAccesses {
    userBusinessAccess(user_Id: "${userId}", active: true) {
      edges {
        node {
          id
          uuid
          linkType
          linkTypeLabel
          businessObjectModel
          objectId
          active
        }
      }
    }
  }
`;

const CREATE_MUTATION = `
  mutation CreateUserBusinessAccess($input: CreateUserBusinessAccessMutationInput!) {
    createUserBusinessAccess(input: $input) {
      clientMutationId
      internalId
    }
  }
`;

const DELETE_MUTATION = `
  mutation DeleteUserBusinessAccess($input: DeleteUserBusinessAccessMutationInput!) {
    deleteUserBusinessAccess(input: $input) {
      clientMutationId
      internalId
    }
  }
`;

const EMPTY_ROW = { linkType: null, businessObjectModel: null, object: null, objectId: null };

/**
 * The business accesses (UBA) of a user: "this user acts under that credential on that
 * business object" (a claim administrator on a health facility, an enrolment officer on a
 * village, any credential a module registers).
 *
 * The links are written by their own mutations (`createUserBusinessAccess`,
 * `deleteUserBusinessAccess`), not by the user's save: adding or removing a row takes
 * effect at once, under the UBA rights (122502 / 122504), and the user form's own dirty
 * state is left alone. So the panel only shows on a user that already exists.
 *
 * A credential (`linkType`) is a code of the backend registry, not a role: rights keep
 * coming from the roles, the UBA-flagged ones only applying where the user holds a link.
 * Which picker selects an object of a given type, and how a stored link is named, comes
 * from the business object registry of fe-core (`helpers/business-objects.js`).
 */
const UserBusinessAccessesPanel = ({ edited, readOnly, modulesManager }) => {
  const dispatch = useDispatch();
  const { formatMessage, formatMessageWithValues } = useTranslations("admin.UserBusinessAccessesPanel", modulesManager);
  const userId = edited?.id ? decodeId(edited.id) : null;
  const canSearch = hasPerms(RIGHT_USER_BUSINESS_ACCESS_SEARCH);
  const canCreate = hasPerms(RIGHT_USER_BUSINESS_ACCESS_CREATE) && !readOnly;
  const canDelete = hasPerms(RIGHT_USER_BUSINESS_ACCESS_DELETE) && !readOnly;
  const isSavedUser = !!userId && UUID_PATTERN.test(userId);

  const { linkTypes, isLoading: loadingLinkTypes, error: linkTypesError, labelOf } = useUbaLinkTypes();
  const {
    data,
    isLoading: loadingLinks,
    error: linksError,
    refetch,
  } = useGraphqlQuery(linksQuery(isSavedUser ? userId : ""), undefined, { skip: !isSavedUser || !canSearch });
  const links = useMemo(() => parseData(data?.userBusinessAccess), [data]);

  const [newRow, setNewRow] = useState(null);
  const createLink = useGraphqlMutation(CREATE_MUTATION, {
    clientMutationLabel: formatMessageWithValues("mutation.create", { username: edited?.username }),
  });
  const deleteLink = useGraphqlMutation(DELETE_MUTATION, {
    clientMutationLabel: formatMessageWithValues("mutation.delete", { username: edited?.username }),
  });

  // a saved link only carries the identifier of its object: name them all in one query
  const { objects } = useBusinessObjects(
    links.map((link) => ({ model: link.businessObjectModel, objectId: link.objectId })),
  );

  if (!isSavedUser || !canSearch) return null;

  /** The models a credential may be used on; none declared means any the frontend knows. */
  const modelsOf = (code) => {
    const models = linkTypes.find((linkType) => linkType.code === code)?.models;
    return models?.length ? models : getBusinessObjectModels();
  };

  const onLinkTypeChanged = (code) => {
    const models = modelsOf(code);
    setNewRow({ ...EMPTY_ROW, linkType: code, businessObjectModel: models.length === 1 ? models[0] : null });
  };

  const isNewRowComplete = !!newRow?.linkType && !!newRow?.businessObjectModel && !!newRow?.objectId;

  const saveNewRow = async () => {
    await createLink.mutate({
      userId,
      linkType: newRow.linkType,
      businessObjectModel: newRow.businessObjectModel,
      objectId: String(newRow.objectId),
    });
    setNewRow(null);
    refetch();
  };

  const confirmDelete = (link) =>
    dispatch(
      coreConfirm(
        formatMessage("delete.confirm.title"),
        formatMessageWithValues("delete.confirm.message", { linkType: labelOf(link.linkType, link.linkTypeLabel) }),
        {
          onConfirm: async () => {
            await deleteLink.mutate({ uuids: [link.uuid] });
            refetch();
          },
        },
      ),
    );

  const renderModelChoice = () => {
    const models = modelsOf(newRow.linkType);
    if (!newRow.linkType || models.length <= 1) return null;
    return (
      <SelectInput
        module="admin"
        strLabel=""
        withLabel={false}
        required
        options={models.map((model) => ({ value: model, label: model }))}
        value={newRow.businessObjectModel}
        onChange={(model) => setNewRow({ ...newRow, businessObjectModel: model, object: null, objectId: null })}
      />
    );
  };

  const busy = createLink.isLoading || deleteLink.isLoading;

  return (
    <StyledPaper>
      <Grid size={12} className="title">
        <Typography variant="h6">{formatMessage("title")}</Typography>
        <Typography variant="caption" className="hint">
          {formatMessage("hint")}
        </Typography>
      </Grid>
      <TableContainer>
        <Table size="small">
          <TableHead className="header">
            <TableRow>
              <TableCell>{formatMessage("table.linkType")}</TableCell>
              <TableCell>{formatMessage("table.businessObject")}</TableCell>
              <TableCell className="actionCell" />
            </TableRow>
          </TableHead>
          <TableBody>
            <ProgressOrError
              progress={loadingLinks || loadingLinkTypes || busy}
              error={linksError || linkTypesError || createLink.error || deleteLink.error}
            />
            {links.map((link) => (
              <TableRow key={link.uuid}>
                <TableCell>{labelOf(link.linkType, link.linkTypeLabel)}</TableCell>
                <TableCell>
                  <BusinessObjectPicker
                    model={link.businessObjectModel}
                    value={objects[businessObjectReferenceKey(link.businessObjectModel, link.objectId)] ?? null}
                    objectId={link.objectId}
                    readOnly
                  />
                </TableCell>
                <TableCell className="actionCell">
                  <IconButton disabled={!canDelete || busy} onClick={() => confirmDelete(link)}>
                    <DeleteIcon />
                  </IconButton>
                </TableCell>
              </TableRow>
            ))}
            {!!newRow && (
              <TableRow>
                <TableCell>
                  <SelectInput
                    module="admin"
                    strLabel=""
                    withLabel={false}
                    required
                    options={linkTypes.map((linkType) => ({ value: linkType.code, label: linkType.label }))}
                    value={newRow.linkType}
                    onChange={onLinkTypeChanged}
                  />
                </TableCell>
                <TableCell>
                  {renderModelChoice()}
                  {!!newRow.businessObjectModel && (
                    <BusinessObjectPicker
                      model={newRow.businessObjectModel}
                      value={newRow.object}
                      objectId={newRow.objectId}
                      required
                      onChange={(object, objectId) => setNewRow({ ...newRow, object, objectId })}
                    />
                  )}
                </TableCell>
                <TableCell className="actionCell">
                  <IconButton disabled={busy} onClick={() => setNewRow(null)}>
                    <DeleteIcon />
                  </IconButton>
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </TableContainer>
      {canCreate &&
        (newRow ? (
          <Button
            className="footer"
            variant="contained"
            disabled={!isNewRowComplete || busy}
            onClick={saveNewRow}
          >
            {formatMessage("table.saveRow")}
          </Button>
        ) : (
          <Button
            className="footer"
            variant="contained"
            startIcon={<AddIcon />}
            disabled={busy || loadingLinkTypes || !linkTypes.length}
            onClick={() => setNewRow(EMPTY_ROW)}
          >
            {formatMessage("table.newRow")}
          </Button>
        ))}
    </StyledPaper>
  );
};

export default withModulesManager(UserBusinessAccessesPanel);
