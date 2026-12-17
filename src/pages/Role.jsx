import React, { Component } from "react";
import { bindActionCreators } from "redux";
import { connect } from "react-redux";
import { injectIntl } from "../helpers/i18n";
import _ from "lodash";
import clsx from "clsx";

import { styled } from "@mui/material/styles";

import {
  withModulesManager,
  withHistory,
  formatMessage,
  formatMessageWithValues,
  journalize,
  Form,
  coreConfirm,
  Helmet,
} from "../index";
import { createRole, updateRole, fetchRole, fetchRoleRights } from "../actions";
import { RIGHT_ROLE_SEARCH, RIGHT_ROLE_CREATE, RIGHT_ROLE_UPDATE, QUERY_STRING_DUPLICATE } from "../constants";
import { prepareForComparison } from "../helpers/utils";
import RoleHeadPanel from "../components/RoleHeadPanel";
import RoleRightsPanel from "../components/RoleRightsPanel";
import RoleUbaRightsPanel from "../components/RoleUbaRightsPanel";

const StyledRole = styled("div")(({ theme }) => ({
  "& .page": theme.page ?? {},
  "& .locked": theme.page?.locked ?? {},
}));

class Role extends Component {
  state = {
    role: {
      isSystem: false,
      isBlocked: false,
      // the two right bags of a role, told apart by `RoleRight.uba`: granted globally,
      // and granted only on the objects the user is linked to (see `docs/rights.md`)
      roleRights: [],
      ubaRoleRights: [],
    },
    reset: 0,
    isLocked: false,
  };

  componentDidMount() {
    if (!!this.props.roleUuid) {
      this.setState(
        (_, props) => ({
          isDuplicate: new URLSearchParams(props.location.search).has(QUERY_STRING_DUPLICATE),
        }),
        () => {
          this.props.fetchRole([`uuid: "${this.props.roleUuid}"`]);
          this.props.fetchRoleRights([`role_Uuid: "${this.props.roleUuid}"`]);
        },
      );
    }
  }

  componentDidUpdate(prevProps, prevState, snapshot) {
    if (prevProps.fetchedRole !== this.props.fetchedRole && !!this.props.fetchedRole) {
      this.setState((state, props) => ({
        role: {
          ...props.role,
          name: state.isDuplicate ? null : props.role.name,
          altLanguage: state.isDuplicate ? null : props.role.altLanguage,
          isSystem: state.isDuplicate ? false : !!props.role.isSystem,
          isBlocked: state.isDuplicate ? false : !!props.role.isBlocked,
          roleRights: state.role.roleRights,
          ubaRoleRights: state.role.ubaRoleRights,
        },
        reset: state.reset + 1,
        isSystemRole: state.isDuplicate ? false : !!props.role.isSystem,
      }));
    } else if (prevProps.fetchedRoleRights !== this.props.fetchedRoleRights && !!this.props.fetchedRoleRights) {
      this.setState((state, props) => ({
        role: {
          ...state.role,
          roleRights: props.roleRights.filter((right) => !right["uba"]).map((right) => right["rightId"]),
          ubaRoleRights: props.roleRights.filter((right) => !!right["uba"]).map((right) => right["rightId"]),
        },
      }));
    } else if (prevProps.submittingMutation && !this.props.submittingMutation) {
      this.props.journalize(this.props.mutation);
      if (!!this.state.role.uuid && !this.state.isDuplicate) {
        this.props.fetchRole([`uuid: "${this.state.role.uuid}"`]);
        this.props.fetchRoleRights([`role_Uuid: "${this.props.roleUuid}"`]);
      } else {
        this.setState({ isDuplicate: false }, () =>
          this.props.fetchRole([`clientMutationId: "${this.props.mutation.clientMutationId}"`]),
        );
      }
    }
  }

  save = (role) => {
    const { intl, createRole, updateRole, coreConfirm } = this.props;
    if (!!role.id && !this.state.isDuplicate) {
      coreConfirm(
        formatMessageWithValues(intl, "core", "roleManagement.updateRole.confirm.title", { label: role.name }),
        formatMessageWithValues(intl, "core", "roleManagement.updateRole.confirm.message", { label: role.name }),
        {
          onConfirm: () =>
            updateRole(
              role,
              formatMessageWithValues(intl, "core", "roleManagement.UpdateRole.mutationLabel", this.titleParams(role)),
            ),
        },
      );
    } else if (!!role.id && this.state.isDuplicate) {
      delete role["id"];
      delete role["uuid"];
      this.setState((state) => ({
        ...state,
        isLocked: true,
      }));
      createRole(
        role,
        formatMessageWithValues(intl, "core", "roleManagement.DuplicateRole.mutationLabel", {
          label: this.props.role.name,
        }),
      );
    } else {
      this.setState((state) => ({
        ...state,
        isLocked: true,
      }));
      createRole(
        role,
        formatMessageWithValues(intl, "core", "roleManagement.CreateRole.mutationLabel", this.titleParams(role)),
      );
    }
  };

  back = () => this.props.history.goBack();

  isFormLocked = () => this.state.isLocked;

  isRequiredFieldsEmpty = () => !(!!this.state.role && !!this.state.role.name);

  isFormValid = () => this.props.isRoleNameValid && !this.props.isRoleNameValidating;

  doesRoleChange = () => {
    const { roleRights, ubaRoleRights } = this.state.role;
    const { stateRole, propsRole, convertedRoleRights, convertedUbaRoleRights } = prepareForComparison(
      this.state.role,
      this.props.role,
      this.props.roleRights,
    );

    if (!_.isEqual(propsRole, stateRole)) return true;
    if (!_.isEqual(_.sortBy(convertedRoleRights), _.sortBy(roleRights))) return true;
    if (!_.isEqual(_.sortBy(convertedUbaRoleRights), _.sortBy(ubaRoleRights))) return true;

    return false;
  };

  canSave = () => !this.isRequiredFieldsEmpty() && this.isFormValid() && this.doesRoleChange() && !this.isFormLocked();

  onEditedChanged = (role) => this.setState({ role });

  titleParams = (role) => ({ label: !!role && !!role.name ? role.name : null });

  render() {
    const { intl, rights, roleUuid } = this.props;
    return (
      <StyledRole>
        {rights.includes(RIGHT_ROLE_SEARCH) && rights.includes(RIGHT_ROLE_CREATE) && (
          <div className={clsx("page", this.state.isLocked && "locked")}>
            <Helmet
              title={formatMessageWithValues(
                this.props.intl,
                "core",
                "roleManagement.role.page.title",
                this.titleParams(this.state.role),
              )}
            />
            <Form
              module="core"
              title="roleManagement.role.page.title"
              titleParams={this.titleParams(this.state.role)}
              edited={this.state.role}
              back={this.back}
              canSave={this.canSave}
              save={this.save}
              onEditedChanged={this.onEditedChanged}
              HeadPanel={RoleHeadPanel}
              Panels={[RoleRightsPanel, RoleUbaRightsPanel]}
              isRequiredFieldsEmpty={this.isRequiredFieldsEmpty()}
              saveTooltip={formatMessage(
                intl,
                "core",
                `roleManagement.saveButton.tooltip.${this.canSave() ? "enabled" : "disabled"}`,
              )}
              isReadOnly={!!this.state.isSystemRole || !rights.includes(RIGHT_ROLE_UPDATE) || this.state.isLocked}
              reset={this.state.reset}
              roleUuid={roleUuid}
              openDirty={rights.includes(RIGHT_ROLE_UPDATE) ? this.save : null}
            />
          </div>
        )}
      </StyledRole>
    );
  }
}

const mapStateToProps = (state, props) => ({
  rights: !!state.core && !!state.core.user && !!state.core.user.i_user ? state.core.user.i_user.rights : [],
  roleUuid: props.match.params.role_uuid,
  fetchedRole: state.core.fetchedRole,
  role: state.core.role,
  fetchedRoleRights: state.core.fetchedRoleRights,
  roleRights: state.core.roleRights,
  submittingMutation: state.core.submittingMutation,
  mutation: state.core.mutation,
  isRoleNameValid: state.core.validationFields?.roleName?.isValid,
  isRoleNameValidating: state.core.validationFields?.roleName?.isValidating,
});

const mapDispatchToProps = (dispatch) => {
  return bindActionCreators({ createRole, updateRole, fetchRole, fetchRoleRights, journalize, coreConfirm }, dispatch);
};

export { StyledRole };
export default withHistory(withModulesManager(injectIntl(connect(mapStateToProps, mapDispatchToProps)(Role))));
