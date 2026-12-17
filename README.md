# openIMIS Frontend Core reference module

This repository holds the files of the openIMIS Frontend Core reference module.
It is dedicated to be deployed as a module of [openimis-fe_js](https://github.com/openimis/openimis-fe_js) and provides

- openIMIS core mechanisms (authentication,...)
- openIMIS core components (Application iteself, MainMenu, JournalDrawer,...)
- openIMIS ModulesManager (loading, configuring and wiring all modules)
- many Generic components to be (re)used in other (business-focused) openimis components
- various helpers (building GraphQL queries,...)

[![License: AGPL v3](https://img.shields.io/badge/License-AGPL%20v3-blue.svg)](https://www.gnu.org/licenses/agpl-3.0)
[![Total alerts](https://img.shields.io/lgtm/alerts/g/openimis/openimis-fe-core_js.svg?logo=lgtm&logoWidth=18)](https://lgtm.com/projects/g/openimis/openimis-fe-core_js/alerts/)

## Core Components

- `App`: application pages container (all openIMIS pages are loaded within that container)
- `AppWrapper`: wrapping main menu around each application page
- `JournalDrawer`: side bar in which mutation journal is displayed
- `AlertDialog`: pop up (modal) dialog to display an alert message (one 'ok' button)
- `ConfirmDialog`: pop up (modal) dialog to display a confirmation message (with 'cancel' / 'confirm' buttons)
- `SelectDialog`: pop up (modal) dialog to display a message and take an action between two options (yes/no, do/do not, continue/go back) - with editable (through the props) button labels, message content and dialog title, without using Redux store and actions
- `FataError`: page for non-recoverable backend access errors
- `Help`: main menu entry for Help (link to manual)
- `Logout`: main menu entry to logout
- `ErrorPage`: displays error messages with status, title, and optional logo. Includes navigation button to the homepage.
- `PermissionCheck`: controls access to a route based on user rights (403 error). Renders content if the user has any of the required rights - counting the rights they only hold where they are linked (UBA bag), a route being a navigation level gate - otherwise shows `ForbiddenPage`.
- `LoadUserBusinessAccesses`: `core.Boot` component loading the UserBusinessAccess links of the current user (renders nothing)
- `ForbiddenPage`: shown when a user lacks permission to access a specific page or resource. Displays an access denied message.
- `NotFoundPage`: appears when a user visits a non-existent route (404 error). Informs the user that the page is unavailable and suggests navigation option.
- `InternalServerErrorPage`: displays a message for a 500 Internal Server Error, informing users of a server-side issue in the application.
- `LanguageQuickPicker` is a component that allows users to quickly switch between different languages. Available on user's navbar.

## Generic Components (to be reused along business-focused components)

- `MainMenuContribution`: generic class for main menu specific contributions (with route,...)
- `AutoSuggestion`: generic suggest-as-you-type (text)input field

  Note: cope with both pre-fetched (cached) suggestion list and query as you type (with debounce)

- `ConstantBasePicker`: fixed list select input field
- `Picker`: dialog-based (i.e. with search criteria) picker (handles pagination,...)
- `Contributions`: generic component to open business components for contributions
- `ControlledField`: field that is skipped based on module configuration
- `TextInput`,`NumberInput`, `AmountInput` & `SelectInput`: generic input components for the various data types
- `ValidatedTextInput`: generic input component which checks the uniqueness of entered data and gives the appropriate information about it
- `FieldLabel`: formatting a label in a form
- `FormattedMessage`: translated text (module/key)
- `ProgressOrError`: display progress during component's asynchronous calls... and hide or diaply error message when asynchronous call returns
- `Searcher`: generic searcher page (with criteria form and result table)
- `SearcherActionButton`: represents an action button used within a search interface.
- `Form`: generic form. Manage dirty state, displays add/save button,...
- `Table`: generic table. Headers (with -sort-actions), rows, optional setting - showOrdinalNumber that will show column with ordinal number as first column, ...
- `BusinessObjectPicker`: picks one object of a `<app_label>.<model>` type through whichever picker its module registered, so a generic screen naming objects by their content type needs no knowledge of them (cfr. the *business objects* helper)

## Role Right Translation Management

This section outlines where translations for Role Rights (permissions) are managed within the openIMIS frontend modules. Understanding this structure is crucial for adding or modifying permission display names.

**Standard Location:**

- By default, translations for Role Rights belonging to a specific module reside within the `en.json` localization file of that module's corresponding frontend package.
- The path typically follows this pattern: `openimis-fe-<module_name>/src/translations/en.json`.
- **Example:** Translations for rights under the `insuree` module (e.g., `insuree.gql_query_insurees_perms`) are located in `openimis-fe-insuree/src/translations/en.json`.

**Centralized Location for Specific Modules:**

- Certain backend modules provide Role Rights but do not have their own dedicated frontend package (`openimis-fe-*`).
- Translations for rights originating from these specific modules are centralized within the core frontend module's localization file: `openimis-fe-core/src/translations/en.json`.
- The modules whose Role Right translations are currently managed in `openimis-fe-core` are:
  - `api_fhir_r4`
  - `report`
  - `api_etl`
- **Example:** The translation for `report.gql_reports_user_activity_perms` ("Report | User Activity") must be defined in `openimis-fe-core/src/translations/en.json`.

**Translation Key and Value Format:**

- **Key:** `module_key.original_permission_string` (e.g., `core.gql_query_users_perms`)
- **Value:** `"ModuleNameInTitleCase | ReadablePermissionNameInTitleCase"` (e.g., `"Core | Query Users"`)

**Fallback for Missing Translations:**

- The system requires a translation entry for every Role Right presented in the UI.
- If a translation cannot be found for a specific right (either because the module providing the translation is not deployed/included, or the specific key is missing from the relevant `en.json` file), the UI will display the right name prefixed with `[No Translation]`.
- **Example:** If the translation for `core.gql_query_users_perms` is missing, it might be displayed as: `[No Translation] Core | Query Users`.

## Advanced Filters Translation Management

All advanced filters translations live under the `core.advancedFilters` namespace, so the UI picks up the right labels from your locale files.

**Default Translations:**

In your locale file (e.g. `translations/en.json`), you’ll find entries like:

```json
{
  "core.advancedFilters.exact": "Exact",
  "core.advancedFilters.iexact": "Exact",
  "core.advancedFilters.istartswith": "Starts with",
  "core.advancedFilters.icontains": "Contains",
  "core.advancedFilters.lt": "Less than",
  "core.advancedFilters.lte": "Less than or equal to",
  "core.advancedFilters.gt": "Greater than",
  "core.advancedFilters.gte": "Greater than or equal to",
  "core.advancedFilters.email": "Email",
  "core.advancedFilters.able_bodied": "Able bodied",
  "core.advancedFilters.national_id": "National ID",
  "core.advancedFilters.educated_level": "Educated level",
  "core.advancedFilters.chronic_illness": "Chronic illness",
  "core.advancedFilters.national_id_type": "National ID type",
  "core.advancedFilters.number_of_elderly": "Number of elderly",
  "core.advancedFilters.number_of_children": "Number of children",
  "core.advancedFilters.beneficiary_data_source": "Beneficiary data source"
}
```

These keys power two reusable React components:

- **CustomFilterFieldStatusPicker**  
  Renders a dropdown of available filter _fields_, using  
  `formatMessage('advancedFilters.<field>')`.

- **CustomFilterTypeStatusPicker**  
  After you pick a field, shows matching filter _types_, also via  
  `formatMessage('advancedFilters.<type>')`.

**How to Add or Update Translations:**

Whenever the **individual** global schema changes (you add or remove a filter field/type), update your locale files:

1. Identify the new key(s):

   - Field → `core.advancedFilters.<new_field>`
   - Type → `core.advancedFilters.<new_type>`

2. Open your locale file, e.g.:

   ```bash
   translations/en.json
   ```

3. Add the translation entry:

   ```json
   {
     "core.advancedFilters.example_field": "Example field"
   }
   ```

## Helpers

### Contexts

- `ToastContext`: This context provides toast notification functionality within the application. It enables you to easily display success, error, warning, or informational messages as toast notifications.
  **To use it**, you need to import `useToast` from `@openimis/fe-core` and use one of the provided functions (e.g., `showSuccess`, `showError`, `showWarning`, `showInfo`) to trigger different types of toast notifications.

### redux actions helpers

- `journalize`: helper to trigger the `CORE_MUTATION_ADD` action (which register a mutation in the journal)
- `fetchCurrentUserBusinessAccesses`: load the UserBusinessAccess links of the current user, what the UBA rights are granted through
- `graphql`: helper to send the GraphQL queries (HTTP POST) and dispatch appropriate actions to redux
- `coreAlert`: helper to open the alert modal pop (cfr. AlertDialog)
- `coreConfirm`: helper to open the confirm modal pop (cfr. ConfirmDialog)

### rights

- `hasPerms`: does the user hold that right? The frontend counterpart of the backend `has_perms`
- `hasPermsAnywhere`: does the user hold that right *somewhere*? The navigation level check (main menu, route guard)
- `hasAnyPerms`, `hasAnyPermsInRange`: any of those rights / any right in a range
- `hasBusinessAccess`: is the user linked to that business object, under the demanded credential (UBA link type)?
- `hasUserLinkType`: does the user hold that credential anywhere? The replacement for testing a role name
- `useUbaLinkTypes`, `ubaLinkTypeLabelKey`, `formatUbaLinkTypeLabel`: the credentials (UBA link types) of the backend registry, labelled for the current language - a deployment translates one by adding `core.uba.link_type.<code>` to its own file, the registry's label being the fallback
- `useHasPerms`, `useHasPermsAnywhere`, `useHasBusinessAccess`, `useHasUserLinkType`, `useUserBusinessAccesses`, `useRights`, `useCurrentUser`: the reactive counterparts, for function components
- `selectUserRights`: the `state.core.user.i_user.rights` selector, to be used in `mapStateToProps`

  Note: no user has to be passed, it is read from the redux store. Rights come in two bags since the
  User Business Access feature (globally granted vs. granted only on the objects the user is linked to),
  which changes *which* check a call site needs: **[read `docs/rights.md`](docs/rights.md)** before using them.

### business objects

- `registerBusinessObject`: declare, for a Django `<app_label>.<model>` type, the published picker selecting one, the projection querying one and the translation key naming the type. A module may also contribute a `core.businessObject.<app_label>.<model>` ref instead of importing the registry
- `getBusinessObject`, `getBusinessObjectModels`, `getBusinessObjectProjection`, `formatBusinessObjectLabel`, `businessObjectId`: read it back
- `useBusinessObjects` / `useBusinessObject`: name stored `{ model, objectId }` references, one batched query using the relay `node` field and each type's projection
- `formatBusinessObjectsQuery`, `parseBusinessObjectsResult`, `businessObjectNodeId`, `businessObjectReferenceKey`: the pure pieces of that resolution

  Note: read by `BusinessObjectPicker` and by the user business accesses (UBA) screens, where an object is only known by its content type and id. Core seeds `location.healthfacility` and `location.location`, the models core's own credentials (CLAIM_ADMIN, ENROLMENT) are held on; any other module registers its own.

### api

- `formatQuery`: helper to format a simple GraphQL query (filters and projections)
- `formatPageQuery`: helper to format a GraphQL query (filters and projections), with pagination (edges and node)
- `formatPageQueryWithCount`: helper to format a GraphQL query, with pagination and totalCount
- `formatMutation`: helper to format a mutation (with clientMutationId and clientMutationLabel)
- `{de|en}codeId`: decoder|encoder for Graphene specific id mechanism
- `parseData`: navigate thru GraphQL standard edges|node structure and parse data from json to js object
- `pageInfo`: extract GraphQL standard pagination info (hasNextPage,...)
- `dispatchMutation{Req|Resp|Err}`: helper to submit a mutation and wait for response/error
- `formatServerError`: helper to format server error (error 500,...)
- `formatGraphQLError`: helper to format a graphql response returning (standard) error
- `openBlob`: helper to open a Blob (pdf,...) as a result of an asynchronous call

### i18n

- `formatMessage`: provide the translation of a module-prefixed key (fall back on openimis-fe_js/translations/ref.json)
- `formatMessageWithValues`: provide the translation of a module-prefixed key, for messages with vairable parts
- `formatAmount`: format an amount as a string
    with config
    - `fe-core`, "thousandSeparator", "fr"
    - `fe-core`, "numberOfDecimals", 2
    the config thousandSeparator set the locale use by Intl.NumberFormat (e.g. "en") if you don't want formatting, set default value ""
    
- `formatDateFromISO`: parse ISO date into (local) datetime

  Note: depends on the selected calendar (Gregorian vs. Nepali)

- `toISODate`: format local date to ISO format

  Note: depends on the selected calendar (Gregorian vs. Nepali)

### Number Formatting

`NumberInput` supports flexible decimal formatting:

- **Auto-detection (default)**: When neither `numberOfDecimals` nor `allowDecimals` is specified, decimals are auto-detected from the value (integers display without decimals, decimal values preserve their precision)
- **Fixed decimals**: Use `numberOfDecimals={N}` prop to enforce N decimal places
- **Integer mode**: Use `allowDecimals={false}` prop to force integer-only input

Monetary amount decimal places can be controlled using the global `fe-core.numberOfDecimals` config (default: 2) or using the `numberOfDecimals` prop on `AmountInput` for individual input fields.

### JSON handler

- `createFieldsBasedOnJSON`: Creates additional fields from a JSON string and returns an array of field objects.
- `renderInputComponent`: Renders the appropriate input component based on the field type and value.

### navigation

- `withHistory`: helper to inject history to any openIMIS component (allow navigation)
- `historyPush`: helper to push a new route to openIMIS navigation

### modules

- `withModulesManager`: helper to inject modulesManager to any openiMIS component

## Available Contribution Points

- `core.Boot`: register components that should be mounted at application start. It allows business modules to load cache at application startup, register to redux events (even when module not yet accessed),... The components registered for this contribution should not render any HTML (render should return null)
- `core.AppBar`: ability to add entries in the AppBar (known usage: insuree Enquiry component)
- `core.MainMenu`: ability to add main menu entries from modules (known usage: claim, insuree,...)
- `core.Router`: ability to register routes in client-side routing (known usage: claim, insuree,...)
- `core.UnauthenticatedRouter`: ability to register routes in client-side routing for pages that don't require user authentication
- `core.LoginPage`: ability to add components to the menu login page

## Contributions

- `core.Router`: registering `roles`, `roles/role` routes in openIMIS client-side router
- `admin.MainMenu`:

  **Roles Management** (`roleManagement.label` translation key)

## Published Components

- `core.DatePicker`, configured date picker (Gregorian vs. Nepali)
- `core.YearPicker`, pick a year within a range
- `core.MonthPicker`, contant-based month picker. Translation keys `month.null`, `month.1`,...
- `core.LanguagePicker`, pick from available languages
- `core.WarningBox`, simple alert component to show warnings or messages, with options to customize its look and size.
- `core.TabPanel`, content of one tab in a tabbed form: renders its children only when `value === index` (props `value`, `index`). Also exported as `TabPanel`. Replaces `policyHolder.TabPanel`, which fe-policyholder keeps as an alias.

## Dispatched Redux Actions

- `CORE_ALERT{_CLEAR}`: display/close the AlertDialog modal pop up
- `CORE_CONFIRM{_CLEAR}`: display/close the ConfirmDialog modal pop up
- `CORE_USERS_CURRENT_USER_{REQ|RESP|ERR}`: retrieve authenticated info (language, rights,...)
- `CORE_MUTATION_{ADD|REQ|RESP|ERR}`: mutation lifecycle (request,...)
- `CORE_HISTORICAL_MUTATIONS_{REQ|RESP|ERR}`: retrieve mutations from previous sessions (init JournalDrawer)
- `CORE_ROLE_MUTATION_{REQ|ERR}`: sending a mutation on Role
- `CORE_ROLES_{REQ|RESP|ERR}`: retrieve Roles
- `CORE_MODULEPERMISSIONS_{REQ|RESP|ERR}`: retrieve permissions of all modules
- `CORE_LANGUAGES_{REQ|RESP|ERR}`: retrieve available languages and their codes
- `CORE_ROLE_{REQ|RESP|ERR}`: retrieve a single Role
- `CORE_ROLERIGHTS_{REQ|RESP|ERR}`: retrieve rights/permissions of a single Role
- `CORE_CREATE_ROLE_RESP`: receive a result of create Role mutation
- `CORE_UPDATE_ROLE_RESP`: receive a result of update Role mutation
- `CORE_DUPLICATE_ROLE_RESP`: receive a result of duplicate Role mutation
- `CORE_DELETE_ROLE_RESP`: receive a result of delete Role mutation
- `CORE_CALENDAR_TYPE_TOGGLE`: set calendar switch status between gregorian and other calendar

## Other Modules Listened Redux Actions

None

## Configurations Options

- `core.PublicPage`: This contributions point serves as the Public Page for the OpenIMIS App. To enable its use, it must be exposed as a **core.PublicPage** contribution point. Additionally, the database configuration variable **App.enablePublicPage** must be set to `true`.
- `showJournalSidebar`: how the Journal is presented, not whether it exists. `true` (default) docks it as an always-visible rail on the right edge, expanded and collapsed with its own chevron. `false` lets it rest at zero width and puts a Journal button in the app bar, next to Logout and Help, that opens it over the page; the button is deliberately not driven by the menu configuration, so `core.AppBarIcons` and `fe-core.menus` cannot remove it. **IMPORTANT**: The Journal provides crucial information about the state of mutations, including whether they succeeded or failed - it stays reachable under either setting for that reason.
- `datePicker`: the concrete date picker to publish as `core.DatePicker` component ("ad"= Gregorian DatePicker, "ne"= Nepali calendar date picker )
- `useDynPermalinks`: use ?dyn=<Base64-URL> when opening in new tab (prevent sending client-side routes to server while) (Default: false)
- `core.JournalDrawer.pollInterval`: poll interval (in ms) to check for mutation status once submitted (Default: 2000)
- `journalDrawer.pageSize`: page size when loading (historical) mutations (Default: `5`)
- `AutoSuggestion.limitDisplay`: threshold to limit the number of items in the auto suggestions (adding 'more options...' message), default: 10
- `AmountInput.currencyPosition`: position of the currency for the AmountInput. Choices are `start` and `end` (default: `start`)
- `menu.variant`: which main menu a wide screen gets, `"AppBar"` (horizontal menu in the top bar, the default) or `"Drawer"` (permanent sidebar down the left edge); `"top"` and `"left"` are accepted as aliases. Below `theme.layout.menuDrawerBreakpoint` neither fits, so a narrow screen always gets the hamburger + overlay drawer regardless of this setting.
- `menuLeft`: **deprecated**, superseded by `menu.variant`. Still honoured: `true` is read as `menu.variant: "Drawer"`.
- `calendarSwitch`: enable calendar switcher toggle on the navbar of the webpage. Currently supports nepali calendar. Default false.
- `secondCalendarFormatting`: formatting options for second calendar (both picker and display), default: "DD-MM-YYYY"
- `secondCalendarFormattingLang`: formatting language for second calendar (when displayed as saved data, not in pickers), default: "en"
- `redirectToCoreMISConfluenceUrl`: clicking on questionmark icon will take you to coreMIS confluence page, default openIMIS manual
- `App.economicUnitConfig`:
  In the specified configuration, when the parameter is set to **true**, it necessitates that users are associated with an Economic Unit. If a user lacks this association, a modal will be displayed to prompt them to establish it. Until the user is linked to a unit, their only authorized action is to log out. The default configuration is **false**.
- `LogoutButton.showMPassProvider`: when activated, routes the user to the saml logout page for secure session termination
- `LoginPage.showMPassProvider`: redirects users to the saml login page, facilitating access to mPass-protected resources
- `secondCalendarType`: type of secondary calendar picker (if enabled), default "nepali"
- `secondCalendarLocale`: locale for secondary calendar picker (if enabled), default "nepali_en",
- `languageQuickPicker`: controls the standalone language switcher in the top-right app bar. `"auto"` (default) shows it unless a `core.AppBarIcons` dropdown already offers language (via a `{ "type": "language" }` sub-item), so the switcher is never duplicated; `true` always shows it, even alongside such a dropdown; `false` never shows it. Set it to `true` to keep the pre-existing standalone picker while still using the profile dropdown. Note this only governs the top-bar layout — the drawer layout (`menuLeft: true`) has never rendered the standalone picker and offers language through the dropdown instead.
- `Input.disabledVisibilityBoost`: This setting enhances the visibility of disabled input fields (e.g., text/number inputs, date pickers). When set to **true**, the label color changes to `#181716`, and the input value color to `#5E5B50`. The default is **false**.
- `limitMutationLogsQuery`: This config to enalble or disable fetchMutationLogs query mutation in core,
- 'shouldFetchInitially' : (bool: true or false ) This config will enable or disable default search (onload in Searcher component) to avoid unnecessary loading until user clicks on filter. Disables if it is set to false.
- `defaultRowsPerPage`: system-wide number of rows per page used by searchers when the user has no preference of their own. Default **10**; the value must be one of `ROWS_PER_PAGE_OPTIONS` (`10`, `20`, `50`, `100`), otherwise it is ignored and 10 is used. The resolution order is: the user's own *Default Rows Per Page* preference (set on the user form, `Administration > Users`) → the `defaultPageSize` prop of the individual `Searcher` → this configuration. Because the preference is stored as `null` until a user explicitly changes it, raising this value moves every such user onto the new default without touching their record.

## Main Menu and Submenu Configuration

### Overview

This document provides guidance on how to configure the Main Menu and its Submenus within the OpenIMIS application. It outlines the structure of menu entries, explains key concepts, and lists all possible configurations extracted from the system.

### Key Concepts

1. **Main Menu and Submenu Structure:**
   - Each menu is uniquely identified by an `id`.
   - Submenus are associated with specific Main Menu entries and cannot currently be added dynamically unless linked to predefined frontend logic.
2. **Attributes of Menu Entries:**
   - **`text`:** Label displayed for the menu entry.
   - **`icon`:** Icon displayed alongside the label.
   - **`route`:** Path to navigate when the menu is clicked.
   - **`filter`:** Logic to determine visibility based on user permissions.
3. **Positioning:**
   - The `position` attribute determines the order of menus and submenus in the interface.
4. **Dynamic Linking:**
   - New menus can be created dynamically, but submenus must be linked to existing application logic.
5. **Keeping old approach:**
   - If you want to keep old approach, just leave 'menus' as empty array or do not put this key into configuration file. In that case menu will be populated in a deault, old way based on the order of modules in openimis.json.

### Additional Notes

- **Dynamic Menu Creation:** New menus can be added dynamically by defining them in the configuration.

- **Submenu Restrictions:** Submenus must be linked to predefined frontend logic and cannot currently be added dynamically.

- **Configuration Management:** Use the `id` field to map menus and submenus to their frontend counterparts for consistent functionality.

### Useful links (openIMIS wiki page on Confluence)

- [More detailed instruction of configuration](https://openimis.atlassian.net/wiki/spaces/OP/pages/4209606659/Solution+Building+configuration+of+Main+Menu+and+Submenus)
- [List of possible configurations of submenus items](https://openimis.atlassian.net/wiki/spaces/OP/pages/4209737755/List+of+submenu+entries+available+in+system)
- [Detailed description of technical approach to achieve having menu configurable](https://openimis.atlassian.net/wiki/spaces/OP/pages/4209803280/Technical+Approach+to+have+Menu+Configuration+flexible).
