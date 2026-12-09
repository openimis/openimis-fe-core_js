import React, { Component, Fragment, useContext, useEffect } from "react";
import { injectIntl, formatMessage } from "../../helpers/i18n";
import { connect } from "react-redux";
import { bindActionCreators } from "redux";

import {
  Button,
  CircularProgress,
  Divider,
  Grid,
  IconButton,
  Menu,
  MenuItem,
  Paper,
  Typography,
  Box,
  MenuList,
} from "@mui/material";
import { styled, alpha } from "@mui/material/styles";
import GetIconComponent from "../../helpers/icons";

const MoreHoriz = GetIconComponent("MoreHoriz");

import { cacheFilters, resetCacheFilters, saveCurrentPaginationPage } from "../../actions";
import { isRowMutationPending, mutationStatus, MUTATION_SUCCESS } from "../../helpers/mutations";
import { DEFAULT, ENTER_KEY, ROWS_PER_PAGE_OPTIONS } from "../../constants";
import { formatSorter, sort } from "../../helpers/api";
import withModulesManager from "../../helpers/modules";
import Contributions from "./Contributions";
import FormattedMessage from "./FormattedMessage";
import ProgressOrError from "./ProgressOrError";
import { ToastContext } from "../../helpers/ToastContext";
import SearcherExport from "./SearcherExport";
import SearcherPane from "./SearcherPane";
import Table from "./Table";
import InfoButton from "./InfoButton";
import { GRID_RESPONSIVE_FULL } from "../../constants/responsiveGrid";

const StyledSearcher = styled("div")(({ theme }) => ({
  width: "100%",
  maxWidth: "100%",
  overflow: "hidden",
  boxSizing: "border-box",
  display: "flex",
  flexDirection: "column",
  gap: theme.spacing(1),
  "& .root": {
    width: "100%",
  },
  "& .paper": {
    ...theme.paper?.body,
    boxShadow: "none",
    width: "100%",
    maxWidth: "100%",
    overflow: "hidden",
    boxSizing: "border-box",
  },
  "& .paperHeader": {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    padding: theme.spacing(0, 1),
    minHeight: "40px",
    width: "100%",
    color: theme.paper?.header?.color || theme.palette.primary.main,
    ...theme.paper?.header,
    backgroundColor: theme.paper?.header?.backgroundColor || theme.palette.primary.light,
  },
  "& .paperHeaderTitle": {
    ...theme.paper?.title,
    backgroundColor: "transparent",
    padding: theme.spacing(0.5, 1),
    border: "none",
    flexGrow: 1,
    flexShrink: 1,
    minWidth: 0,
    color: "inherit",
    display: "flex",
    alignItems: "center",
  },
  "& .paperHeaderMessage": {
    ...theme.paper?.message,
    backgroundColor: "transparent",
    whiteSpace: "nowrap",
  },
  "& .paperHeaderAction": {
    ...theme.paper?.action,
    backgroundColor: "transparent",
    paddingInline: 5,
  },
  "& .tableHeaderAction": theme.table?.headerAction,
  "& .processing": {
    margin: theme.spacing(1),
  },
  "& .searcherActions": {
    paddingTop: theme.spacing(1),
    paddingBottom: theme.spacing(1),
    gap: theme.spacing(1),
    backgroundColor: theme.palette.background.default,
    border: 0,
    display: "flex",
    justifyContent: "flex-end",
  },
  "& .tableContainer": {
    ...(theme.table?.container ?? {}),
    boxShadow: theme.shadows[2],
    width: "100%",
    maxWidth: "100%",
    overflow: "auto",
    display: "flex",
    flexDirection: "column",
    "& button": {
      whiteSpace: "nowrap",
    },
  },
  "& .infoSection": {
    display: "flex",
    justifyContent: "start",
    alignItems: "center",
    gap: theme.spacing(1),
  },
}));

class SelectionPane extends Component {
  render() {
    const { module, selectionMessage, selection } = this.props;
    if (!selectionMessage || !selection || !selection.length) return null;
    return (
      <Typography>
        <FormattedMessage
          module={module}
          id={selectionMessage}
          values={{
            count: <b>{selection.length}</b>,
          }}
        />
      </Typography>
    );
  }
}

class SelectionMenu extends Component {
  state = {
    anchorEl: null,
  };

  openMenu = (e) => this.setState({ anchorEl: e.currentTarget });

  closeMenu = (e) => this.setState({ anchorEl: null });

  action = (a) => {
    this.setState({ anchorEl: null }, (e) => this.props.triggerAction(a));
  };
  renderButtons = (entries, contributionKey) => (
    <Box
      sx={{
        display: "flex",
        alignItems: "center"
      }}>
      {entries.map((i, idx) => (
        <Box key={`selectionsButtons-${idx}`} className="paperHeaderAction">
          <Button color="inherit" onClick={(e) => this.action(i.action)}>
            {i.text}
          </Button>
        </Box>
      ))}
      {/* Export and contributed actions are menu items: MUI 9's MenuItem needs a menu
          around it, so the row is a horizontal MenuList, laid out like the Box it was. */}
      <MenuList disablePadding sx={{ display: "flex", alignItems: "center" }}>
        {this.props.exportable && (
          <SearcherExport
            selection={this.props.selection}
            selectWithCheckbox={this.props.selectWithCheckbox}
            filters={this.props.filters}
            exportFetch={this.props.exportFetch}
            additionalExportFields={this.props.additionalExportFields}
            exportFields={this.props.exportFields}
            exportFieldsColumns={this.props.exportFieldsColumns}
            chooseExportableColumns={this.props.chooseExportableColumns}
            label={this.props.exportFieldLabel}
            chooseFileFormat={this.props.chooseFileFormat}
            exportFileFormats={this.props.exportFileFormats}
            exportFileFormat={this.props.exportFileFormat}
            setExportFileFormat={this.props.setExportFileFormat}
            downloadWithIconButton={this.props.downloadWithIconButton}
            displayClearAllColsButton={this.props.displayClearAllColsButton}
          />
        )}
        {!!contributionKey && (
          <Contributions
            actionHandler={this.action}
            refetch={this.props.refetch}
            clearSelected={this.props.clearSelected}
            withSelection={this.props.withSelection}
            selection={this.props.selection}
            contributionKey={contributionKey}
            downloadWithIconButton={this.props.downloadWithIconButton}
          />
        )}
      </MenuList>
    </Box>
  );

  renderMenu = (entries, contributionKey) => {
    return (
      <Box
        sx={{
          display: "flex",
          alignItems: "center"
        }}>
        <Box className="paperHeaderAction">
          <IconButton onClick={this.openMenu}>
            <MoreHoriz />
          </IconButton>
        </Box>
        <Menu open={!!this.state.anchorEl} anchorEl={this.state.anchorEl} onClose={this.closeMenu} keepMounted>
          {entries.map((i, idx) => (
            <MenuItem key={`selectionsMenu-${idx}`} onClick={(e) => this.action(i.action)}>
              {i.text}
            </MenuItem>
          ))}
          {this.props.exportable && (
            <SearcherExport
              selection={this.props.selection}
              selectWithCheckbox={this.props.selectWithCheckbox}
              filters={this.props.filters}
              exportFetch={this.props.exportFetch}
              exportFields={this.props.exportFields}
              exportFieldsColumns={this.props.exportFieldsColumns}
              chooseExportableColumns={this.props.chooseExportableColumns}
              additionalExportFields={this.props.additionalExportFields}
              chooseFileFormat={this.props.chooseFileFormat}
              exportFileFormats={this.props.exportFileFormats}
              downloadWithIconButton={this.props.downloadWithIconButton}
              displayClearAllColsButton={this.props.displayClearAllColsButton}
            />
          )}
          {!!contributionKey && (
            <Contributions
              actionHandler={this.action}
              selection={this.props.selection}
              contributionKey={contributionKey}
            />
          )}
        </Menu>
      </Box>
    );
  };
  render() {
    const {
      modulesManager,
      intl,
      canSelectAll,
      selection,
      clearSelected,
      selectAll,
      actions = [],
      processing,
      actionsContributionKey = null,
    } = this.props;

    let contributed_entries = modulesManager.getContribs(actionsContributionKey);
    if (!actions.length && !contributed_entries) return null;
    if (processing) {
      return <CircularProgress className="processing" size={24} />;
    }

    let entries = [];
    let selectionCount = selection.length;
    if (!!selectionCount) {
      entries.push({ text: formatMessage(intl, "claim", "clearSelected"), action: clearSelected });
    }
    if (!!canSelectAll && canSelectAll(this.props.selection)) {
      entries.push({ text: formatMessage(intl, "claim", "selectAll"), action: selectAll });
    }
    actions.forEach((a) => {
      if (a.enabled(selection)) {
        entries.push({ text: formatMessage(intl, "claim", a.label), action: a.action });
      }
    });

    if (this.props.selectWithCheckbox) {
      return this.renderButtons([], actionsContributionKey);
    }

    if (entries.length > 2 || (this.props.exportable && entries.length >= 1)) {
      return this.renderMenu(entries, actionsContributionKey);
    }

    return this.renderButtons(entries, actionsContributionKey);
  }
}

const StyledSelectionMenu = injectIntl(withModulesManager(SelectionMenu));

// A GraphQL error often arrives alongside perfectly usable rows: a field the user may
// not read is nulled on the rows concerned and reported in `errors`, while every other
// row comes back intact. Raising it as a toast keeps those rows on screen.
const ErrorToast = ({ error }) => {
  const toast = useContext(ToastContext);
  const detail = error?.detail || error?.message;
  useEffect(() => {
    if (detail) {
      toast?.showError(detail);
    }
  }, [detail, toast]);
  return null;
};

class Searcher extends Component {
  // User preference first, then the Searcher's own prop, then the system-wide
  // `fe-core.defaultRowsPerPage` configuration.
  resolveInitialPageSize = (props = this.props) => {
    const userDefaultRowsPerPage = props?.user?.i_user?.default_rows_per_page;
    if (ROWS_PER_PAGE_OPTIONS.includes(userDefaultRowsPerPage)) {
      return userDefaultRowsPerPage;
    }
    if (ROWS_PER_PAGE_OPTIONS.includes(props.defaultPageSize)) {
      return props.defaultPageSize;
    }
    const configuredRowsPerPage = props.modulesManager.getConf(
      "fe-core",
      "defaultRowsPerPage",
      DEFAULT.ROWS_PER_PAGE,
    );
    return ROWS_PER_PAGE_OPTIONS.includes(configuredRowsPerPage) ? configuredRowsPerPage : DEFAULT.ROWS_PER_PAGE;
  };

  state = {
    filters: {},
    orderBy: null,
    page: 0,
    pageSize: this.resolveInitialPageSize(),
    afterCursor: null,
    beforeCursor: null,
    selection: [],
    selectAll: 0,
    clearAll: 0,
    menuAnchor: null,
  };
  constructor(props) {
    super(props);
    this.miniFilterPane = props.modulesManager.getConf("fe-core", "miniFilterPane", false);
    this.fetchEnabled = props.modulesManager.getConf("fe-core", "shouldFetchInitially", true);
    this.searchOnResetFilters = props.modulesManager.getConf("fe-core", "shouldSearchOnResetFilters", true);
  }
  // A row carries the clientMutationId of the mutation that is changing it, and
  // the journal holds that mutation's status: that pair is the whole link. While
  // it is pending the row shows as locked; when it reaches SUCCESS the current
  // page is re-read, which is what makes a deleted row disappear and an updated
  // one refresh. On ERROR the row simply stops being pending.
  //
  // Only rows already loaded here are considered: nothing is fetched to
  // materialise a row, and a searcher that is not mounted does nothing at all.
  //
  // A mutation the backend ran inline is journalled with its final status (the
  // module journalizes the response) and never shows as RECEIVED: any status
  // before SUCCESS counts, an unknown one included.
  componentDidUpdate(prevProps) {
    if (prevProps.mutations === this.props.mutations) return;
    const landed = (this.props.items ?? []).some((item) => {
      const id = item?.clientMutationId;
      if (!id) return false;
      return (
        mutationStatus(prevProps.mutations, id) !== MUTATION_SUCCESS &&
        mutationStatus(this.props.mutations, id) === MUTATION_SUCCESS
      );
    });
    // Re-read the page in place rather than applyFilters(), which would reset
    // pagination and throw the user back to the first page after a delete.
    if (landed) this.requestFetch(this.filtersToQueryParams());
  }

  // Incremented for every fetch this searcher asks for. Passed as the second
  // argument to the `fetch` prop so a module can tell "the user asked again"
  // from "the variables changed": useGraphqlQuery dedupes on deep-equal
  // variables, which silently turns a Search on unedited filters - or a plain
  // refresh - into nothing at all. A module driving its query through Redux
  // dispatches on every call already and can ignore it.
  fetchToken = 0;

  requestFetch = (filters) => {
    this.fetchToken += 1;
    return this.props.fetch(filters, this.fetchToken);
  };

  componentDidMount() {
    document.addEventListener("keypress", this.handleEnter);
    const cacheKey = this._getCacheKey();
    var filters = this.props.filtersCache[cacheKey] || this.props.defaultFilters || {};
    this.setState(
      (state, props) => ({
        filters,
        pageSize: this.resolveInitialPageSize(props),
        orderBy: props.defaultOrderBy,
      }),
      (e) => {
        if (this.fetchEnabled) {
          this.applyFilters();
        }
      },
    );
  }

  componentWillUnmount() {
    if (this.props.resetFiltersOnUnmount) {
      const cacheKey = this._getCacheKey();
      this.props.resetCacheFilters(cacheKey);
      this.resetFilters();
    }
  }

  _getCacheKey() {
    const { cachePerTab, cacheTabName, cacheFiltersKey } = this.props;
    return cachePerTab && cacheTabName ? `${cacheFiltersKey}-${cacheTabName}` : cacheFiltersKey;
  }

  filtersToQueryParams = () => {
    const { page, afterCursor, beforeCursor } = this.state;
    const { module, saveCurrentPaginationPage } = this.props;
    saveCurrentPaginationPage(page, afterCursor, beforeCursor, module);
    if (this.props.filtersToQueryParams) return this.props.filtersToQueryParams(this.state);
    let prms = Object.keys(this.state.filters)
      .filter((f) => !!this.state.filters[f]["filter"])
      .map((f) => this.state.filters[f]["filter"]);
    if (!this.state.beforeCursor && !this.state.afterCursor) {
      prms.push(`first: ${this.state.pageSize}`);
    }
    if (!!this.state.afterCursor) {
      prms.push(`after: "${this.state.afterCursor}"`);
      prms.push(`first: ${this.state.pageSize}`);
    }
    if (!!this.state.beforeCursor) {
      prms.push(`before: "${this.state.beforeCursor}"`);
      prms.push(`last: ${this.state.pageSize}`);
    }
    if (!!this.state.orderBy) {
      prms.push(`orderBy: ["${this.state.orderBy}"]`);
    }
    return prms;
  };

  resetFilters = () => {
    this.setState(
      (state, props) => ({
        filters: { ...this.props.defaultFilters },
        orderBy: props.defaultOrderBy,
      }),
      (e) => !this.searchOnResetFilters ? null : this.applyFilters(),
    );
  };

  onChangeFilters = (fltrs) => {
    // Updater form: several calls batched in one event must each start from the
    // previous call's filters, not from the same stale this.state.
    this.setState((state) => {
      const filters = { ...state.filters };
      fltrs.forEach((filter) => {
        if (filter.value === null) {
          delete filters[filter.id];
        } else {
          filters[filter.id] = { value: filter.value, filter: filter.filter };
        }
      });
      return { filters };
    });
  };

  _notifyFiltersApplied = () => {
    if (this.props.onFiltersApplied) {
      this.props.onFiltersApplied(this.state.filters);
    }
  };

  _cacheAndApply = () => {
    var filters = this.filtersToQueryParams();
    if (!!this.props.cacheFiltersKey) {
      const cacheKey = this._getCacheKey();
      this.props.cacheFilters(cacheKey, this.state.filters);
      this.requestFetch(filters);
    } else {
      this.requestFetch(filters);
    }

    this._notifyFiltersApplied();
  };

  applyFilters = () => {
    this.setState(
      (state, props) => ({
        page: 0,
        afterCursor: null,
        beforeCursor: null,
        clearAll: state.clearAll + 1,
      }),
      this._cacheAndApply,
    );
  };

  deleteFilter = (filter) => {
    this.setState((state) => {
      // Work on a copy: state.filters is the object cached in core.filtersCache,
      // which must not be written in place.
      const filters = { ...state.filters };
      delete filters[filter];
      return {
        filters,
        page: 0,
        afterCursor: null,
        beforeCursor: null,
      };
    }, this._cacheAndApply);
  };

  clearSelected = (e) => {
    this.setState((state, props) => ({ clearAll: state.clearAll + 1 }));
  };

  selectAll = (e) => {
    this.setState((state) => ({ selectAll: state.selectAll + 1 }));
  };

  onChangeSelection = (selection) => {
    this.setState({ selection });
  };

  onChangeRowsPerPage = (cnt) => {
    this.setState(
      {
        pageSize: cnt,
        page: 0,
        afterCursor: null,
        beforeCursor: null,
      },
      (e) => this.requestFetch(this.filtersToQueryParams()),
    );
  };

  onChangePage = (page, nbr) => {
    if (nbr > this.state.page) {
      this.setState(
        (state, props) => ({
          page: state.page + 1,
          beforeCursor: null,
          afterCursor: props.itemsPageInfo.endCursor,
        }),
        (e) => this.requestFetch(this.filtersToQueryParams()),
      );
    } else if (nbr < this.state.page) {
      this.setState(
        (state, props) => ({
          page: state.page - 1,
          beforeCursor: props.itemsPageInfo.startCursor,
          afterCursor: null,
        }),
        (e) => this.requestFetch(this.filtersToQueryParams()),
      );
    }
  };

  openMenu = (event) => {
    this.setState({ menuAnchor: event.currentTarget });
  };

  closeMenu = () => {
    this.setState({ menuAnchor: null });
  };

  triggerAction = (a) => {
    let s = [...this.state.selection];
    this.setState(
      (state, props) => ({
        selection: [],
        clearAll: state.clearAll + 1,
      }),
      (e) => a(s),
    );
  };

  headerActions = (filters) => {
    if (!!this.props.headerActions) return this.props.headerActions(filters);
    if (!!this.props.sorts) {
      return this.props.sorts(filters).map((s) =>
        !!s
          ? [
              () =>
                this.setState(
                  (state, props) => ({ orderBy: sort(state.orderBy, s[0], s[1]) }),
                  (e) => this.requestFetch(this.filtersToQueryParams()),
                ),
              () => formatSorter(this.state.orderBy, s[0], s[1]),
            ]
          : [null, () => null],
      );
    }
    return [];
  };

  renderSearcherActions = () => {
    const { searcherActions } = this.props;

    return searcherActions.map(
      (action, idx) =>
        action.authorized && (
          <Grid key={`searcher-action-${idx}`}>
            <Button
              key={action.label}
              onClick={action.onClick}
              startIcon={action.icon}
              variant="contained"
              color="primary"
              className="actionButton"
            >
              <Typography variant="body2" sx={{
                color: "inherit"
              }}>{action.label}</Typography>
            </Button>
          </Grid>
        ),
    );
  };

  handleEnter = (event) => {
    const activeName = document.activeElement.name;
    if (event.key == ENTER_KEY && !!activeName && activeName != "enquiryField") {
      let filters = { ...this.state.filters };
      this.setState({ filters }, (e) => this.applyFilters());
    }
  };

  render() {
    const {
      module,
      canSelectAll = null,
      contributionKey = null,
      FilterPane,
      FilterExt,
      filterPaneContributionsKey = null,
      tableTitle,
      rowIdentifier,
      rowsPerPageOptions,
      rowLocked = () => false,
      rowHighlighted = () => false,
      rowHighlightedAlt = () => false,
      rowSecondaryHighlighted = () => false,
      rowDisabled = () => false,
      selectionMessage = null,
      preHeaders = null,
      headers = null,
      aligns = null,
      items,
      itemsPageInfo,
      fetchingItems,
      fetchedItems,
      errorItems,
      itemFormatters,
      detailRowFormatter = null,
      onRowClick = null,
      onDoubleClick,
      actions,
      processing = false,
      withSelection = null,
      actionsContributionKey = null,
      withPagination = true,
      exportable = false,
      exportFetch = null,
      exportFields = ["id"],
      exportFieldsColumns,
      intl,
      isCustomFiltering = false,
      objectForCustomFiltering = null,
      additionalCustomFilterParams = null,
      moduleName = null,
      objectType = null,
      appliedCustomFilters = null,
      setAppliedCustomFilters = null,
      appliedFiltersRowStructure = null,
      setAppliedFiltersRowStructure = null,
      applyNumberCircle = null,
      exportFieldLabel = null,
      showOrdinalNumber = false,
      chooseExportableColumns = false,
      additionalExportFields,
      chooseFileFormat = false,
      exportFileFormats = {},
      exportFileFormat,
      setExportFileFormat,
      selectWithCheckbox = false,
      enableActionButtons = false,
      searcherActions = [],
      downloadWithIconButton = false,
      displayClearAllColsButton,
      infoButtonContent = "",
      searcherActionsPosition = "top-right",
    } = this.props;
    return (
      <StyledSearcher>
        {!!FilterPane && (
          <SearcherPane
            module={module}
            reset={this.resetFilters}
            refresh={this.applyFilters}
            del={this.deleteFilter}
            filters={this.state.filters}
            filterPane={
              <FilterPane
                filters={this.state.filters}
                onChangeFilters={this.onChangeFilters}
                FilterExt={FilterExt}
                filterPaneContributionsKey={filterPaneContributionsKey}
                reset={this.state.clearAll}
              />
            }
            isCustomFiltering={isCustomFiltering}
            objectForCustomFiltering={objectForCustomFiltering}
            additionalCustomFilterParams={additionalCustomFilterParams}
            moduleName={moduleName}
            objectType={objectType}
            setAppliedCustomFilters={setAppliedCustomFilters}
            appliedCustomFilters={appliedCustomFilters}
            onChangeFilters={this.onChangeFilters}
            appliedFiltersRowStructure={appliedFiltersRowStructure}
            setAppliedFiltersRowStructure={setAppliedFiltersRowStructure}
            applyNumberCircle={applyNumberCircle}
          />
        )}
        {!!contributionKey && <Contributions contributionKey={contributionKey} />}
        <Paper className="paper">
          {enableActionButtons && searcherActionsPosition !== "header-right" && (
            <Grid container className="searcherActions" sx={{
              justifyContent: "flex-end"
            }}>
              {this.renderSearcherActions()}
            </Grid>
          )}
          <Box className="tableContainer">
            {errorItems && !items?.length ? (
              <ProgressOrError error={errorItems} />
            ) : (
              <Fragment>
                {!!errorItems && <ErrorToast error={errorItems} />}
                <Grid container className="paperHeader" wrap="nowrap" sx={{
                  alignItems: "center"
                }}>
                  <Grid
                    size={GRID_RESPONSIVE_FULL}
                    className="paperHeaderTitle"
                    sx={{
                      display: "flex",
                      alignItems: "center"
                    }}>
                    <div className="infoSection">
                      {infoButtonContent && <InfoButton content={infoButtonContent} />}
                      <Typography variant="inherit" noWrap>
                        {!fetchingItems ? tableTitle : formatMessage(intl, "core", "table.resultsLoading")}
                      </Typography>
                    </div>
                  </Grid>
                  <Grid
                    sx={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "flex-end",
                      flexShrink: 0
                    }}>
                    <Box className="paperHeaderMessage" sx={{
                      px: 1
                    }}>
                      <SelectionPane
                        module={module}
                        selectionMessage={selectionMessage}
                        selection={this.state.selection}
                      />
                    </Box>
                    {fetchedItems && searcherActionsPosition === "header-right" && this.renderSearcherActions()}
                    {fetchedItems && (
                      <Box className="paperHeaderAction" sx={{
                        px: 1
                      }}>
                        <StyledSelectionMenu
                          selectWithCheckbox={selectWithCheckbox}
                          refetch={this.applyFilters}
                          withSelection={withSelection}
                          canSelectAll={canSelectAll}
                          selection={this.state.selection}
                          items={items}
                          clearSelected={this.clearSelected}
                          selectAll={this.selectAll}
                          triggerAction={this.triggerAction}
                          actions={actions}
                          processing={processing}
                          actionsContributionKey={actionsContributionKey}
                          filters={this.state.filters}
                          exportable={exportable}
                          exportFetch={exportFetch}
                          exportFields={exportFields}
                          exportFieldsColumns={exportFieldsColumns}
                          exportFieldLabel={exportFieldLabel}
                          chooseExportableColumns={chooseExportableColumns}
                          additionalExportFields={additionalExportFields}
                          chooseFileFormat={chooseFileFormat}
                          exportFileFormats={exportFileFormats}
                          exportFileFormat={exportFileFormat}
                          setExportFileFormat={setExportFileFormat}
                          downloadWithIconButton={downloadWithIconButton}
                          displayClearAllColsButton={displayClearAllColsButton}
                        />
                      </Box>
                    )}
                  </Grid>
                </Grid>
                <Divider />
                <Grid size={12}>
                  <Table
                    size="small"
                    module={module}
                    selectWithCheckbox={selectWithCheckbox}
                    fetching={fetchingItems}
                    preHeaders={!!preHeaders && preHeaders(this.state.selection)}
                    headers={headers(this.state.filters)}
                    headerActions={this.headerActions(this.state.filters)}
                    aligns={!!aligns && aligns()}
                    itemFormatters={itemFormatters(this.state.filters)}
                    detailRowFormatter={detailRowFormatter}
                    onRowClick={onRowClick}
                    rowLocked={(i) => rowLocked(this.state.selection, i) || isRowMutationPending(this.props.mutations, i)}
                    rowHighlighted={(i) => rowHighlighted(this.state.selection, i)}
                    rowHighlightedAlt={(i) => rowHighlightedAlt(this.state.selection, i)}
                    rowSecondaryHighlighted={(i) => rowSecondaryHighlighted(i)}
                    rowDisabled={(i) => rowDisabled(this.state.selection, i)}
                    items={items}
                    withPagination={withPagination}
                    withSelection={withSelection}
                    itemIdentifier={rowIdentifier}
                    selection={this.state.selection}
                    selectAll={this.state.selectAll}
                    clearAll={this.state.clearAll}
                    onChangeSelection={this.onChangeSelection}
                    onDoubleClick={onDoubleClick}
                    page={this.state.page}
                    pageSize={this.state.pageSize}
                    count={itemsPageInfo?.totalCount}
                    onChangePage={this.onChangePage}
                    rowsPerPageOptions={rowsPerPageOptions}
                    onChangeRowsPerPage={this.onChangeRowsPerPage}
                    showOrdinalNumber={showOrdinalNumber}
                  />
                </Grid>
              </Fragment>
            )}
          </Box>
        </Paper>
      </StyledSearcher>
    );
  }
}

const mapStateToProps = (state) => ({
  filtersCache: !!state.core && state.core.filtersCache,
  user: state.core?.user,
  paginationPage: state.core?.savedPagination?.paginationPage,
  afterCursor: state.core?.savedPagination?.afterCursor,
  beforeCursor: state.core?.savedPagination?.beforeCursor,
  // This is not used directly, but is needed for Searcher component to be rerendered on change of calendar type
  isSecondaryCalendarEnabled: state.core.isSecondaryCalendarEnabled ?? false,
  mutations: state.core?.mutations ?? [],
});

const mapDispatchToProps = (dispatch) => {
  return bindActionCreators({ cacheFilters, resetCacheFilters, saveCurrentPaginationPage }, dispatch);
};

export { StyledSearcher };
export { SelectionPane };
export default withModulesManager(injectIntl(connect(mapStateToProps, mapDispatchToProps)(Searcher)));
