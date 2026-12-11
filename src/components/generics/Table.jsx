import React, { Component } from "react";
import clsx from "clsx";
import { injectIntl, formatMessage, formatMessageWithValues } from "../../helpers/i18n";
import _ from "lodash";
import { connect } from "react-redux";
import GetIconComponent from "../../helpers/icons";

const DeleteIcon = GetIconComponent("Delete");
import { styled } from "@mui/material/styles";
import {
  Typography,
  Divider,
  Box,
  IconButton,
  Table as MUITable,
  TableRow,
  TableHead,
  TableBody,
  TableCell,
  TableFooter,
  Grid,
  TablePagination,
  Checkbox,
  Tooltip,
} from "@mui/material";
import FormattedMessage from "./FormattedMessage";
import ProgressOrError from "./ProgressOrError";
import withModulesManager from "../../helpers/modules";
import { DEFAULT } from "../../constants";
import { saveCurrentUserDefaultRowsPerPage } from "../../actions";

const StyledTable = styled("div")(({ theme }) => ({
  "& .table": {
    ...(theme.table ?? {}),
    width: "100%",
  },
  "& .MuiTableCell-root": {
    padding: theme.spacing(0.5, 1),
    borderColor: theme.palette.divider,
  },
  "& .MuiTableRow-root:hover": {
    backgroundColor: theme.palette.action.hover,
  },
  "& .tableTitle": {
    ...theme.table?.title,
    padding: theme.spacing(1, 2),
  },
  "& .tableHeader": theme.table?.header,
  "& .tableRow": theme.table?.row,
  "& .tableLockedRow": theme.table?.lockedRow,
  "& .tableLockedCell": theme.table?.lockedCell,
  "& .tableHighlightedRow": theme.table?.highlightedRow,
  "& .tableHighlightedCell": theme.table?.highlightedCell,
  "& .tableHighlightedAltRow": theme.table?.highlightedAltRow,
  "& .tableSecondaryHighlightedRow": theme.table?.secondaryHighlightedRow,
  "& .tableSecondaryHighlightedCell": theme.table?.secondaryHighlightedCell,
  "& .tableHighlightedAltCell": theme.table?.highlightedAltCell,
  "& .tableDisabledRow": theme.table?.disabledRow,
  "& .tableDisabledCell": theme.table?.disabledCell,
  "& .tableFooter": theme.table?.footer,
  "& .pager": theme.table?.pager,
  "& .left": {
    textAlign: "left",
  },
  "& .right": {
    textAlign: "right",
  },
  "& .center": {
    textAlign: "center",
  },
  "& .clickable": {
    cursor: "pointer",
  },
  "& .loader": {
    position: "absolute",
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
    background: "rgba(0, 0, 0, 0.12)",
  },
  "& .paginationWrapper": {
    display: "flex",
    justifyContent: "flex-start",
    alignItems: "center",
    width: "100%",
  },
  "& .lockControl": {
    display: "flex",
    alignItems: "center",
    marginRight: theme.spacing(2),
  },
}));

class Table extends Component {
  state = {
    selection: {},
    isRowsPerPageLocked: false,
  };

  _atom = (a) =>
    !!a &&
    a.reduce((m, i) => {
      m[this.itemIdentifier(i)] = i;
      return m;
    }, {});

  componentDidMount() {
    if (this.props.withSelection) {
      this.setState((state, props) => ({
        selection: this._atom(props.selection || []),
      }));
    }
    const rowsPerPage = this.getCurrentRowsPerPage();
    const userDefaultRowsPerPage = this.props.user?.i_user?.default_rows_per_page;
    this.setState({ isRowsPerPageLocked: userDefaultRowsPerPage === rowsPerPage });
  }

  componentDidUpdate(prevProps, prevState, snapshot) {
    if (this.props.withSelection && prevProps.selectAll !== this.props.selectAll) {
      this.setState(
        (state, props) => ({
          selection: _.merge(state.selection, this._atom(props.items)),
        }),
        (e) => !!this.props.onChangeSelection && this.props.onChangeSelection(Object.values(this.state.selection)),
      );
    }
    if (this.props.withSelection && prevProps.clearAll !== this.props.clearAll) {
      this.setState(
        { selection: {} },
        (e) => !!this.props.onChangeSelection && this.props.onChangeSelection(Object.values(this.state.selection)),
      );
    }
    const prevUserDefaultRowsPerPage = prevProps.user?.i_user?.default_rows_per_page;
    const userDefaultRowsPerPage = this.props.user?.i_user?.default_rows_per_page;
    const rowsPerPage = this.getCurrentRowsPerPage();
    if (prevUserDefaultRowsPerPage !== userDefaultRowsPerPage) {
      this.setState({ isRowsPerPageLocked: userDefaultRowsPerPage === rowsPerPage });
    }
  }

  // The one place the effective page size is decided. `pageSize` is the controlled
  // value, so it wins whenever the caller passes one; without it, fall back the same
  // way Searcher.resolveInitialPageSize does - the user's own preference, then the
  // system-wide `fe-core.defaultRowsPerPage` - rather than to the first entry of
  // whatever options list this table happens to show.
  getCurrentRowsPerPage = () => {
    const { pageSize, rowsPerPageOptions = [10, 20, 50], modulesManager, user } = this.props;
    if (pageSize) return Number(pageSize);
    const userDefault = Number(user?.i_user?.default_rows_per_page);
    if (rowsPerPageOptions.includes(userDefault)) return userDefault;
    const configured = Number(modulesManager.getConf("fe-core", "defaultRowsPerPage", DEFAULT.ROWS_PER_PAGE));
    return rowsPerPageOptions.includes(configured) ? configured : rowsPerPageOptions[0];
  };

  onToggleRowsPerPageLock = async (e) => {
    const { intl } = this.props;
    const isRowsPerPageLocked = e.target.checked;
    this.setState({ isRowsPerPageLocked });
    const defaultRowsPerPage = isRowsPerPageLocked ? this.getCurrentRowsPerPage() : null;
    const clientMutationLabel = formatMessage(intl, "core", "Table.lockRowsPerPage.mutationLabel");
    await this.props.saveCurrentUserDefaultRowsPerPage(defaultRowsPerPage, clientMutationLabel);
  };

  itemIdentifier = (i) => {
    if (!!this.props.itemIdentifier) {
      return this.props.itemIdentifier(i);
    } else {
      return i.uuid;
    }
  };

  isSelected = (i) => !!this.props.withSelection && !!this.state.selection[this.itemIdentifier(i)];

  select = (i, e) => {
    if (e.type === "click" || this.props.selectWithCheckbox) {
      if (!this.props.withSelection) return;
      let s = this.state.selection;
      let id = this.itemIdentifier(i);
      if (!!s[id]) {
        delete s[id];
      } else if (this.props.withSelection === "multiple") {
        s[id] = i;
      } else {
        s = { [id]: i };
      }
      this.setState({ selection: s });
      // Called from the event, not from a setState callback: React then commits the caller's
      // update together with this one. From the callback, it is a nested update of the
      // commit, and React 19 throws after 50 of them when boxes are checked in one burst.
      this.props.onChangeSelection?.(Object.values(s));
    }
  };

  selectAll = async () => {
    const { withSelection, onChangeSelection, items } = this.props;
    const { selection } = this.state;

    if (!withSelection) return;

    let newSelection = {};

    if (!Object.keys(selection).length) {
      newSelection = this._atom(items);
    }

    this.setState({ selection: newSelection });
    onChangeSelection?.(Object.values(newSelection));
  };

  headerAction = (a) => (
    <Box sx={{
      flexGrow: 1
    }}>
      <Box
        sx={{
          display: "flex",
          justifyContent: "flex-end"
        }}>
        {a()}
      </Box>
    </Box>
  );

  calculateOrdinalNumber = (iidx, isPaginationEnabled) => {
    let currentIndex;
    if (isPaginationEnabled) {
      const page = this.props.page || 0;
      const ordinalNumberFrom = page * this.getCurrentRowsPerPage() + 1;
      currentIndex = iidx + ordinalNumberFrom;
    } else {
      currentIndex = iidx + 1;
    }
    return currentIndex;
  };

  render() {
    const {
      intl,
      modulesManager,
      module,
      header,
      preHeaders,
      headers,
      aligns = [],
      headerSpans = [],
      headerActions = [],
      colSpans = [],
      items,
      itemFormatters,
      detailRowFormatter = null,
      onRowClick = null,
      rowHighlighted = null,
      rowHighlightedAlt = null,
      rowSecondaryHighlighted = null,
      rowDisabled = null,
      rowLocked = null,
      withPagination = false,
      page = 0,
      pageSize,
      count,
      size,
      rowsPerPageOptions = [10, 20, 50],
      onChangeRowsPerPage,
      onChangePage,
      onDoubleClick,
      onDelete = null,
      fetching = null,
      error = null,
      showOrdinalNumber = false,
      extendHeader,
      disableDeleteOnEmptyRow = false,
      selectWithCheckbox = false,
      withSelection = false,
    } = this.props;

    let localHeaders = [...(headers || [])];
    let localPreHeaders = !!preHeaders ? [...preHeaders] : null;
    let localItemFormatters = [...itemFormatters];
    var i = !!headers && headers.length;
    while (localHeaders && i--) {
      if (modulesManager?.hideField(module, localHeaders[i])) {
        if (!!localPreHeaders) localPreHeaders.splice(i, 1);
        if (!!aligns && aligns.length > i) aligns.splice(i, 1);
        if (!!headerSpans && headerSpans.length > i) headerSpans.splice(i, 1);
        if (!!headerActions && headerActions.length > i) headerActions.splice(i, 1);
        if (!!colSpans && colSpans.length > i) colSpans.splice(i, 1);
        localHeaders.splice(i, 1);
        localItemFormatters.splice(i, 1);
      }
    }

    if (!!onDelete) {
      if (localPreHeaders) localPreHeaders.push("");
      localHeaders.push("");
      localItemFormatters.push((i, idx) => {
        const isEmpty = disableDeleteOnEmptyRow ? _.isEmpty(i) : false;
        return (
          <IconButton disabled={isEmpty} onClick={(e) => onDelete(idx)}>
            <DeleteIcon />
          </IconButton>
        );
      });
    }

    const rowsPerPage = this.getCurrentRowsPerPage();
    const numSelected = Object.keys(this.state.selection || {}).length;

    if (showOrdinalNumber) {
      localHeaders.unshift("core.Table.ordinalNumberHeader");
    }

    return (
      <StyledTable>
        <Box
          sx={{
            position: "relative",
            overflow: "auto"
          }}>
          {header && (
            <Grid
              container
              className="tableTitle"
              sx={{
                alignItems: "center",
                justifyContent: "space-between"
              }}>
              {extendHeader ? (
                <>
                  <Grid size={6}>
                    <Typography variant="h6">{header}</Typography>
                  </Grid>
                  <Grid
                    container
                    direction="row"
                    size={6}
                    sx={{
                      alignItems: "center",
                      justifyContent: "space-between"
                    }}>
                    {extendHeader && extendHeader()}
                  </Grid>
                </>
              ) : (
                <Grid size={12}>
                  <Typography variant="h6">{header}</Typography>
                </Grid>
              )}
            </Grid>
          )}
          <Divider />
          <MUITable className="table" size={size}>
            {!!localPreHeaders && localPreHeaders.length > 0 && (
              <TableHead>
                <TableRow>
                  {localPreHeaders.map((h, idx) => {
                    if (headerSpans.length > idx && !headerSpans[idx]) return null;
                    return (
                      <TableCell
                        colSpan={headerSpans.length > idx ? headerSpans[idx] : 1}
                        className={clsx("tableHeader", aligns.length > idx && aligns[idx])}
                        key={`preh-${idx}`}
                      >
                        {!!h && h}
                      </TableCell>
                    );
                  })}
                </TableRow>
              </TableHead>
            )}
            {!!localHeaders && localHeaders.length > 0 && (
              <TableHead>
                <TableRow>
                  {selectWithCheckbox && withSelection && (
                    <TableCell padding="checkbox">
                      <Checkbox
                        color="primary"
                        indeterminate={numSelected > 0 && numSelected < count}
                        checked={count > 0 && numSelected === count}
                        onChange={(e) => this.selectAll(e)}
                      />
                    </TableCell>
                  )}
                  {localHeaders.map((h, idx) => {
                    if (headerSpans.length > idx && !headerSpans[idx]) return null;
                    return (
                      <TableCell colSpan={headerSpans.length > idx ? headerSpans[idx] : 1} key={`h-${idx}`}>
                        {!!h && (
                          <Box
                            style={{
                              width: "100%",
                              cursor: headerActions.length > idx && !!headerActions[idx][0] ? "pointer" : "",
                            }}
                            onClick={headerActions.length > idx ? headerActions[idx][0] : null}
                            className="tableHeader"
                            sx={{
                              display: "flex",
                              alignItems: "center",
                              justifyContent: aligns.length > idx ? aligns[idx] : "left"
                            }}>
                            <Box>
                              {typeof h === "function" ? (
                                <Box>{h(this.state, this.props)}</Box>
                              ) : (
                                <FormattedMessage module={module} id={h} />
                              )}
                            </Box>
                            {headerActions.length > idx ? this.headerAction(headerActions[idx][1]) : null}
                          </Box>
                        )}
                      </TableCell>
                    );
                  })}
                </TableRow>
              </TableHead>
            )}
            <TableBody>
              {items &&
                items.length > 0 &&
                items.map((i, iidx) => {
                  const detail = detailRowFormatter && detailRowFormatter(i, iidx);
                  return (
                    <React.Fragment key={iidx}>
                      <TableRow
                        selected={this.isSelected(i)}
                        onClick={(e) => {
                          !selectWithCheckbox && this.select(i, e);
                          onRowClick?.(i, e);
                        }}
                        onContextMenu={onDoubleClick ? () => onDoubleClick(i, true) : undefined}
                        onDoubleClick={onDoubleClick ? () => onDoubleClick(i) : undefined}
                        className={clsx(
                          "tableRow",
                          !!rowLocked && rowLocked(i) ? "tableLockedRow" : null,
                          !!rowHighlighted && rowHighlighted(i) ? "tableHighlightedRow" : null,
                          !!rowHighlightedAlt && rowHighlightedAlt(i) ? "tableHighlightedAltRow" : null,
                          !!rowSecondaryHighlighted && rowSecondaryHighlighted(i)
                            ? "tableSecondaryHighlightedRow"
                            : null,
                          !!rowDisabled && rowDisabled(i) ? "tableDisabledRow" : null,
                          (!!onDoubleClick || !!onRowClick) && "clickable",
                        )}
                      >
                        {selectWithCheckbox && withSelection && (
                          <TableCell padding="checkbox">
                            <Checkbox
                              checked={this.isSelected(i)}
                              onChange={(e) => this.select(i, e)}
                              color="primary"
                            />
                          </TableCell>
                        )}
                        {showOrdinalNumber && (
                          <TableCell
                            className={clsx(
                              !!rowLocked && rowLocked(i) ? "tableLockedCell" : null,
                              !!rowHighlighted && rowHighlighted(i) ? "tableHighlightedCell" : null,
                              !!rowHighlightedAlt && rowHighlightedAlt(i) ? "tableHighlightedAltCell" : null,
                              !!rowSecondaryHighlighted && rowSecondaryHighlighted(i)
                                ? "tableSecondaryHighlightedCell"
                                : null,
                              !!rowDisabled && rowDisabled(i) ? "tableDisabledCell" : null,
                              aligns.length > 0 && aligns[0],
                            )}
                            key={`v-${this.calculateOrdinalNumber(iidx, withPagination)}-0`}
                          >
                            <span>{this.calculateOrdinalNumber(iidx, withPagination)}</span>
                          </TableCell>
                        )}
                        {localItemFormatters &&
                          localItemFormatters.map((f, fidx) => {
                            if (colSpans.length > fidx && !colSpans[fidx]) return null;
                            // NOTE: The 'f' function can explicitly be set to null, enabling the option to omit
                            // a column  and suppress its display under specific conditions.
                            if (f === null) return null;
                            return (
                              <TableCell
                                colSpan={colSpans.length > fidx ? colSpans[fidx] : 1}
                                className={clsx(
                                  !!rowLocked && rowLocked(i) ? "tableLockedCell" : null,
                                  !!rowHighlighted && rowHighlighted(i) ? "tableHighlightedCell" : null,
                                  !!rowHighlightedAlt && rowHighlightedAlt(i) ? "tableHighlightedAltCell" : null,
                                  !!rowSecondaryHighlighted && rowSecondaryHighlighted(i)
                                    ? "tableSecondaryHighlightedCell"
                                    : null,
                                  !!rowDisabled && rowDisabled(i) ? "tableDisabledCell" : null,
                                  aligns.length > fidx && aligns[fidx],
                                )}
                                key={`v-${iidx}-${fidx}`}
                              >
                                {f(i, iidx)}
                              </TableCell>
                            );
                          })}
                      </TableRow>
                      {!!detail && (
                        <TableRow>
                          <TableCell
                            colSpan={
                              localItemFormatters.length +
                              (selectWithCheckbox && withSelection ? 1 : 0) +
                              (showOrdinalNumber ? 1 : 0)
                            }
                          >
                            {detail}
                          </TableCell>
                        </TableRow>
                      )}
                    </React.Fragment>
                  );
                })}
            </TableBody>
            {!!withPagination && !!count && (
              <TableFooter className="tableFooter">
                <TableRow>
                  <TableCell colSpan={localItemFormatters.length + (selectWithCheckbox ? 1 : 0)}>
                    <Box className="paginationWrapper">
                      <Box className="lockControl">
                        <Tooltip title={formatMessage(intl, "core", "Table.lockRowsPerPage.tooltip")}>
                          <Checkbox checked={this.state.isRowsPerPageLocked} onChange={this.onToggleRowsPerPageLock} />
                        </Tooltip>
                        {formatMessage(intl, "core", "Table.lockRowsPerPage.label")}
                      </Box>
                      <TablePagination
                        className="pager"
                        component="div"
                        labelRowsPerPage={formatMessage(intl, "core", "rowsPerPage")}
                        labelDisplayedRows={({ from, to, count }) =>
                          `${from}-${to} ${formatMessageWithValues(intl, "core", "ofPages")} ${count}`
                        }
                        count={count}
                        page={page}
                        rowsPerPage={rowsPerPage}
                        rowsPerPageOptions={rowsPerPageOptions}
                        onRowsPerPageChange={(e) =>
                          !this.state.isRowsPerPageLocked && onChangeRowsPerPage?.(e.target.value)
                        }
                        onPageChange={onChangePage}
                        slotProps={{
                          select: { disabled: this.state.isRowsPerPageLocked }
                        }}
                      />
                    </Box>
                  </TableCell>
                </TableRow>
              </TableFooter>
            )}
          </MUITable>
          {(fetching || error) && (
            <Grid
              className="loader"
              container
              sx={{
                justifyContent: "center",
                alignItems: "center"
              }}>
              <ProgressOrError progress={items?.length && fetching} error={error} />
            </Grid>
          )}
        </Box>
      </StyledTable>
    );
  }
}

export { StyledTable };

const mapStateToProps = (state) => ({
  user: state.core?.user,
});

const mapDispatchToProps = {
  saveCurrentUserDefaultRowsPerPage,
};

export default withModulesManager(injectIntl(connect(mapStateToProps, mapDispatchToProps)(Table)));
