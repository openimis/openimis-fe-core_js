import App from "./components/App";
import AppBarIconButton from "./components/AppBarIconButton";
import React from "react";
import messages_en from "./translations/en.json";
import messages_admin_en from "./admin/translations/en.json";

// Admin imports
import UsersPage from "./admin/pages/UsersPage";
import UserPage from "./admin/pages/UserPage";
import UserPicker from "./admin/components/pickers/UserPicker";
import EnrolmentOfficerPicker from "./admin/components/pickers/EnrolmentOfficerPicker";
import SubstitutionEnrolmentOfficerPicker from "./admin/components/pickers/SubstitutionEnrolmentOfficerPicker";
import UserRolesPicker from "./admin/components/pickers/UserRolesPicker";
import UserTypesPicker from "./admin/components/pickers/UserTypesPicker";
import PaymentPointManagerPicker from "./admin/components/pickers/PaymentPointManagerPicker";
import adminReducer from "./admin/reducer";
import { USER_PICKER_PROJECTION } from "./admin/actions";
import {
  RIGHT_PRODUCTS,
  RIGHT_HEALTHFACILITIES,
  RIGHT_PRICELISTMS,
  RIGHT_PRICELISTMI,
  RIGHT_MEDICALSERVICES,
  RIGHT_MEDICALITEMS,
  RIGHT_USERS,
  RIGHT_LOCATIONS,
} from "./admin/constants";
import AutoSuggestion from "./components/inputs/AutoSuggestion";
import Autocomplete from "./components/inputs/Autocomplete";
import Contributions from "./components/generics/Contributions";
import Tab from "./components/generics/Tab";
import Block from "./components/generics/Block";
import ControlledField from "./components/generics/ControlledField";
import Error from "./components/generics/Error";
import FatalError from "./components/generics/FatalError";
import AlertForwarder from "./components/generics/AlertForwarder";
import FieldLabel from "./components/generics/FieldLabel";
import Form from "./components/generics/Form";
import FormPanel from "./components/generics/FormPanel";
import FormattedMessage from "./components/generics/FormattedMessage";
import PagedDataHandler from "./components/generics/PagedDataHandler";
import SelectInput from "./components/inputs/SelectInput";
import TextInput from "./components/inputs/TextInput";
import ValidatedTextInput from "./components/inputs/ValidatedTextInput";
import ValidatedTextAreaInput from "./components/inputs/ValidatedTextAreaInput";
import TextAreaInput from "./components/inputs/TextAreaInput";
import AmountInput from "./components/inputs/AmountInput";
import NumberInput from "./components/inputs/NumberInput";
import FakeInput from "./components/inputs/FakeInput";
import MainMenuContribution from "./components/generics/MainMenuContribution";
import ProgressOrError from "./components/generics/ProgressOrError";
import ProxyPage from "./components/generics/ProxyPage";
import PublishedComponent from "./components/generics/PublishedComponent";
import Table from "./components/generics/Table";
import TableService from "./components/generics/TableService";
import TableServiceReview from "./components/generics/TableServiceReview";
import SearcherExport from "./components/generics/SearcherExport";
import Searcher from "./components/generics/Searcher";
import SearcherPane from "./components/generics/SearcherPane";
import Filter from "./components/generics/Filter";
import openIMISDatePicker from "./pickers/DatePicker";
import Picker from "./components/generics/Picker";
import ConstantBasedPicker from "./components/generics/ConstantBasedPicker";
import CustomFilterFieldStatusPicker from "./pickers/CustomFilterFieldStatusPicker";
import CustomFilterTypeStatusPicker from "./pickers/CustomFilterTypeStatusPicker";
import YearPicker from "./pickers/YearPicker";
import MonthPicker from "./pickers/MonthPicker";
import LanguagePicker from "./pickers/LanguagePicker";
import AuthorityPicker from "./pickers/AuthorityPicker";
import Helmet from "./helpers/Helmet";
import GetIconComponent from "./helpers/icons";
import ActionMenu from "./components/ActionMenu";

const AccountBox = GetIconComponent("AccountBox");
const Person = GetIconComponent("Person");
import Roles from "./pages/Roles";
import Role from "./pages/Role";
import reducer from "./reducer";
import ErrorBoundary from "./helpers/ErrorBoundary";
import ConfirmDialog from "./components/dialogs/ConfirmDialog";
import SelectDialog from "./components/dialogs/SelectDialog";
import ResponsiveDialog from "./components/dialogs/ResponsiveDialog";
import AdvancedFiltersDialog from "./components/dialogs/AdvancedFiltersDialog";
import WarningBox from "./components/generics/WarningBox";
import TabPanel from "./components/generics/TabPanel";
import MetadataViewer from "./components/generics/MetadataViewer";
import {
  baseApiUrl,
  apiHeaders,
  graphql,
  graphqlMutation,
  graphqlWithVariables,
  journalize,
  autoJournalize,
  coreAlert,
  coreConfirm,
  clearConfirm,
  fetchMutation,
  waitForMutation,
  mutationErrorText,
  prepareMutation,
  clearCurrentPaginationPage,
  fetchCustomFilter,
  fetchPasswordPolicy,
  loadUser,
} from "./actions";
import {
  formatMessage,
  formatMessageWithValues,
  formatDateFromISO,
  formatDateTimeFromISO,
  toISODate,
  toISODateTime,
  formatAmount,
  withTooltip,
  useTranslations,
} from "./helpers/i18n";
import {
  decodeId,
  encodeId,
  formatQuery,
  formatPageQuery,
  formatPageQueryWithCount,
  parseData,
  pageInfo,
  formatServerError,
  formatGraphQLError,
  isSessionError,
  isImpersonationError,
  clearExpiredSession,
  formatMutation,
  dispatchMutationReq,
  dispatchMutationResp,
  dispatchMutationErr,
  dispatchMutationDefault,
  openBlob,
  sort,
  formatSorter,
  formatGQLString,
  formatNodeQuery,
} from "./helpers/api";
import { downloadExport } from "./helpers/downloadExport";
import {
  useDebounceCb,
  usePrevious,
  useGraphqlQuery,
  useBoolean,
  useGraphqlMutation,
  useAuthentication,
  useUserQuery,
} from "./helpers/hooks";
import {
  useLocalStorage,
  getLocalStorage,
  setLocalStorage,
  removeLocalStorage,
  clearLocalStorage,
} from "./helpers/useLocalStorage";
import withHistory, {
  historyPush,
  useLocation,
  useHistory,
  useParams,
  useRouteMatch,
  Link,
  Redirect,
  NavLink,
} from "./helpers/history";
import { useToast } from "./helpers/ToastContext";
import { usePublicPageLanguage } from "./helpers/PublicPageLanguageContext";
import { validatePassword } from "./helpers/passwordValidator";
import { passwordGenerator } from "./helpers/passwordGenerator";
import { createFieldsBasedOnJSON, renderInputComponent } from "./helpers/json-handler-utils";
import withModulesManager, { useModulesManager, modulesManagerCtx } from "./helpers/modules";
import { formatJsonField } from "./helpers/jsonExt";
import {
  RIGHT_ROLE_SEARCH,
  CLEARED_STATE_FILTER,
  DEFAULT,
  EXPORT_FILE_FORMATS,
  ROWS_PER_PAGE_OPTIONS,
} from "./constants";
import {
  GRID_RESPONSIVE_STANDARD,
  GRID_RESPONSIVE_SMALL,
  GRID_RESPONSIVE_LARGE,
  GRID_RESPONSIVE_FULL,
  GRID_RESPONSIVE_HALF,
} from "./constants/responsiveGrid";
import { authMiddleware } from "./middlewares";
import RefreshAuthToken from "./components/RefreshAuthToken";
import UserActivityReport from "./reports/UserActivityReport";
import RegistersStatusReport from "./reports/RegistersStatusReport";
import SearcherActionButton from "./components/generics/SearcherActionButton";
import InfoButton from "./components/generics/InfoButton";
import LoginPage from "./pages/LoginPage";
import EnrolSecondFactorPage from "./pages/EnrolSecondFactorPage";
import SecondFactorEnrolment from "./components/SecondFactorEnrolment";
import RecoveryCodes from "./components/RecoveryCodes";
import SecondFactorPage from "./pages/SecondFactorPage";
import LogoutPage from "./pages/LogoutPage";

const ROUTE_SECOND_FACTOR = "profile/secondFactor";

const ROUTE_ROLES = "roles";
const ROUTE_ROLE = "roles/role";

// Admin routes
const ROUTE_ADMIN_USERS = "admin/users";
const ROUTE_ADMIN_USER_OVERVIEW = "admin/users/overview";
const ROUTE_ADMIN_USER_NEW = "admin/users/new";

const DEFAULT_CONFIG = {
  "showJournalSidebar": true,
  // System-wide default number of rows per page, used when the user has no
  // `defaultRowsPerPage` preference of their own. Must be one of ROWS_PER_PAGE_OPTIONS.
  "defaultRowsPerPage": DEFAULT.ROWS_PER_PAGE,
  // "auto" | true | false — see DEFAULT.LANGUAGE_QUICK_PICKER.
  "languageQuickPicker": DEFAULT.LANGUAGE_QUICK_PICKER,
  "translations": [
    { key: "en", messages: messages_en },
    { key: "en", messages: messages_admin_en },
  ],
  "reducers": [
    { key: "core", reducer: reducer },
    { key: "admin", reducer: adminReducer },
  ],
  "reports": [
    {
      key: "user_activity",
      component: UserActivityReport,
      isValid: (values) => values.dateFrom && values.dateTo,
      getParams: (values) => {
        const params = {};
        if (values.user) {
          params.requested_user_id = decodeId(values.user.iUser.id);
        }
        if (values.action) {
          params.action = values.action;
        }
        if (values.entity) {
          params.entity = values.entity;
        }
        params.date_start = values.dateFrom;
        params.date_end = values.dateTo;
        return params;
      },
    },
    {
      key: "registers_status",
      component: RegistersStatusReport,
      isValid: (values) => true,
      getParams: (values) => {
        const params = {};
        if (values.region) {
          params.requested_region_id = decodeId(values.region.id);
        }
        if (values.district) {
          params.requested_district_id = decodeId(values.district.id);
        }
        return params;
      },
    },
  ],
  "middlewares": [authMiddleware],
  "refs": [
    { key: "core.JournalDrawer.pollInterval", ref: 2000 },
    { key: "core.YearPicker", ref: YearPicker },
    { key: "core.MonthPicker", ref: MonthPicker },
    { key: "core.LanguagePicker", ref: LanguagePicker },
    { key: "core.AuthorityPicker", ref: AuthorityPicker },
    { key: "core.TabPanel", ref: TabPanel },
    { key: "core.route.role", ref: ROUTE_ROLE },
    // Admin refs
    { key: "admin.UserPicker", ref: UserPicker },
    { key: "admin.EnrolmentOfficerPicker", ref: EnrolmentOfficerPicker },
    { key: "admin.SubstitutionEnrolmentOfficerPicker", ref: SubstitutionEnrolmentOfficerPicker },
    { key: "admin.UserRolesPicker", ref: UserRolesPicker },
    { key: "admin.UserTypesPicker", ref: UserTypesPicker },
    { key: "admin.UserPicker.projection", ref: USER_PICKER_PROJECTION },
    { key: "admin.users", ref: ROUTE_ADMIN_USERS },
    { key: "admin.userOverview", ref: ROUTE_ADMIN_USER_OVERVIEW },
    { key: "admin.userNew", ref: ROUTE_ADMIN_USER_NEW },
    { key: "admin.PaymentPointManagerPicker", ref: PaymentPointManagerPicker },
  ],
  "core.Boot": [RefreshAuthToken],
  "core.Router": [
    {
      path: ROUTE_ROLES,
      text: "core.roleManagement.label",
      id: "admin.roleManagement",
      component: Roles,
      rights: [RIGHT_ROLE_SEARCH],
      icon: "AccountBox",
    },
    { path: ROUTE_ROLE + "/:role_uuid?", component: Role, rights: [RIGHT_ROLE_SEARCH], icon: "AccountBox" },
    // Admin routes
    {
      path: ROUTE_ADMIN_USERS,
      text: "admin.menu.users",
      id: "admin.users",
      component: UsersPage,
      rights: [RIGHT_USERS],
      icon: "Person",
    },
    { path: ROUTE_ADMIN_USER_NEW, component: UserPage, rights: [RIGHT_USERS], icon: "Person" },
    { path: `${ROUTE_ADMIN_USER_OVERVIEW}/:user_id`, component: UserPage, rights: [RIGHT_USERS], icon: "Person" },
    { path: "logout", component: LogoutPage, exact: true },
    {
      path: ROUTE_SECOND_FACTOR,
      component: SecondFactorPage,
      text: "core.menu.secondFactor",
      icon: "Fingerprint",
      id: "core.secondFactor",
    },
  ],
  "core.MainMenu": [{ name: "AdminMainMenu", id: "admin.MainMenu", text: "admin.mainMenu", icon: "LocationCity" }],
  // Default profile dropdown, used when no backend config declares core.AppBarIcons.
  // `impersonation` self-hides for non-superusers; an overriding config may omit it.
  "core.AppBarIcons": [
    {
      id: "core.profileMenu",
      position: 100,
      icon: "AccountCircle",
      text: "core.profileMenu",
      entries: [
        { id: "core.profileMenu.myProfile", position: 1, route: "profile/myProfile", icon: "AccountCircle", text: "core.profileMenu.myProfile" },
        { id: "core.profileMenu.changePassword", position: 2, route: "profile/changePassword", icon: "Password", text: "core.profileMenu.changePassword" },
        { position: 3, type: "impersonation" },
        { position: 4, type: "divider" },
        { position: 5, type: "language", text: "core.LanguagePicker.label" },
      ],
    },
  ],
  "fe-core.menus": [],
  "fe-core.menu_strategy": "default",
  "invoice.SubjectAndThirdpartyPicker": [
    {
      type: "user",
      picker: UserPicker,
      pickerProjection: USER_PICKER_PROJECTION,
    },
  ],
  "admin.MainMenu": [
    {
      route: ROUTE_ROLES,
    },
    {
      route: ROUTE_ADMIN_USERS,
      withDivider: true,
    },
  ],
};

export const CoreModule = (cfg) => {
  let def = { ...DEFAULT_CONFIG };
  def.refs.push({ key: "core.DatePicker", ref: openIMISDatePicker });
  // The menu entry exists only while the feature does. fe-profile owns the
  // parent menu (id "profile.MainMenu"); the ModulesManager folds any module's
  // entries under that key into it, the way admin.MainMenu above is folded in.
  if (cfg?.["App.secondFactor"]) {
    // position sorts within the menu (prepareMenuLevel, default 99, stable);
    // without it core loads before fe-profile and this lands above the
    // profile entries that were there first.
    def["profile.MainMenu"] = [{ route: ROUTE_SECOND_FACTOR, position: 100 }];
  }
  return { ...def, ...cfg };
};

export function combine(...hocs) {
  return function (Component) {
    return hocs.reduceRight((acc, hoc) => hoc(acc), Component);
  };
}

export * from "./helpers/utils";
export { injectIntl } from "./helpers/i18n";
export {
  Tab,
  GetIconComponent,
  Helmet,
  baseApiUrl,
  AdvancedFiltersDialog,
  fetchCustomFilter,
  apiHeaders,
  graphql,
  graphqlWithVariables,
  graphqlMutation,
  journalize,
  autoJournalize,
  fetchMutation,
  waitForMutation,
  mutationErrorText,
  fetchPasswordPolicy,
  prepareMutation,
  downloadExport,
  coreAlert,
  coreConfirm,
  clearConfirm,
  clearCurrentPaginationPage,
  loadUser,
  openBlob,
  sort,
  formatSorter,
  withHistory,
  useLocation,
  useHistory,
  useParams,
  useRouteMatch,
  Link,
  Redirect,
  NavLink,
  validatePassword,
  historyPush,
  decodeId,
  encodeId,
  withModulesManager,
  useModulesManager,
  modulesManagerCtx,
  formatQuery,
  formatPageQuery,
  formatPageQueryWithCount,
  formatMutation,
  formatNodeQuery,
  dispatchMutationReq,
  dispatchMutationResp,
  dispatchMutationErr,
  dispatchMutationDefault,
  parseData,
  pageInfo,
  formatServerError,
  formatGraphQLError,
  isSessionError,
  isImpersonationError,
  clearExpiredSession,
  formatMessage,
  formatMessageWithValues,
  formatDateFromISO,
  formatDateTimeFromISO,
  toISODate,
  toISODateTime,
  formatAmount,
  formatGQLString,
  formatJsonField,
  withTooltip,
  App,
  Autocomplete,
  AutoSuggestion,
  Block,
  Contributions,
  ControlledField,
  Picker,
  Error,
  FatalError,
  AlertForwarder,
  WarningBox,
  TabPanel,
  MetadataViewer,
  SelectInput,
  TextInput,
  ValidatedTextInput,
  ValidatedTextAreaInput,
  TextAreaInput,
  AmountInput,
  FakeInput,
  YearPicker,
  MonthPicker,
  LanguagePicker,
  PagedDataHandler,
  Form,
  FormPanel,
  FieldLabel,
  FormattedMessage,
  NumberInput,
  MainMenuContribution,
  ProgressOrError,
  ProxyPage,
  PublishedComponent,
  Table,
  TableService,
  TableServiceReview,
  SearcherExport,
  Searcher,
  SearcherPane,
  Filter,
  SelectDialog,
  ResponsiveDialog,
  ConstantBasedPicker,
  CustomFilterFieldStatusPicker,
  CustomFilterTypeStatusPicker,
  ErrorBoundary,
  useTranslations,
  useDebounceCb,
  usePrevious,
  useGraphqlQuery,
  useGraphqlMutation,
  useUserQuery,
  ConfirmDialog,
  useAuthentication,
  useBoolean,
  useLocalStorage,
  getLocalStorage,
  setLocalStorage,
  removeLocalStorage,
  clearLocalStorage,
  CLEARED_STATE_FILTER,
  createFieldsBasedOnJSON,
  renderInputComponent,
  SearcherActionButton,
  passwordGenerator,
  EXPORT_FILE_FORMATS,
  ROWS_PER_PAGE_OPTIONS,
  useToast,
  InfoButton,
  usePublicPageLanguage,
  AppBarIconButton,
  LoginPage,
  EnrolSecondFactorPage,
  SecondFactorEnrolment,
  RecoveryCodes,
  GRID_RESPONSIVE_STANDARD,
  GRID_RESPONSIVE_SMALL,
  GRID_RESPONSIVE_LARGE,
  GRID_RESPONSIVE_FULL,
  GRID_RESPONSIVE_HALF,
  RIGHT_PRODUCTS,
  RIGHT_HEALTHFACILITIES,
  RIGHT_PRICELISTMS,
  RIGHT_PRICELISTMI,
  RIGHT_MEDICALSERVICES,
  RIGHT_MEDICALITEMS,
  RIGHT_USERS,
  RIGHT_LOCATIONS,
  ActionMenu,
};
