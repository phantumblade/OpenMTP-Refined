import React, { PureComponent } from 'react';
import { withStyles } from '@material-ui/core/styles';
import Paper from '@material-ui/core/Paper';
import classNames from 'classnames';
import hotkeys from 'hotkeys-js';
import FileExplorerTableBodyRender from './FileExplorerTableBodyRender';
import FileExplorerTableFooterRender from './FileExplorerTableFooterRender';
import { styles } from '../styles/FileExplorerBodyRender';
import { fileExplorerKeymaps } from '../../../constants/keymaps';
import {
  isFileExplorerOnFocus,
  toggleFileExplorerDeviceType,
  undefinedOrNull,
} from '../../../utils/funcs';
import { FILE_EXPLORER_DEFAULT_FOCUSSED_DEVICE_TYPE } from '../../../constants';
import { FILE_EXPLORER_BODY_WRAPPER_ID } from '../../../constants/dom';
import { DEVICE_TYPE } from '../../../enums';
import FileExplorerSearchBar from './FileExplorerSearchBar';
import FolderLoadingVeil from './FolderLoadingVeil';
import {
  EMPTY_FILE_DATE_FILTER,
  filterFileNodesByDate,
} from '../../../helpers/fileDateFilter';
import {
  filterFileNodesByType,
  getFileTypeOptions,
} from '../../../helpers/fileTypeFilter';
import { FILE_KIND_FILTER } from '../../../helpers/fileKindFilter';
import { isFolderWaiting } from '../../../helpers/folderListing';
import { translate } from '../../../i18n';

class FileExplorerBodyRender extends PureComponent {
  constructor(props) {
    super(props);
    const { deviceType } = this.props;

    this.fileExplorerKeymapString = null;
    this.focussedFileExplorerDeviceTypeCached =
      FILE_EXPLORER_DEFAULT_FOCUSSED_DEVICE_TYPE;
    this.fileExplorerBodyWrapperId = `${FILE_EXPLORER_BODY_WRAPPER_ID}-${deviceType}`;
    this.acceleratorIgnoreList = ['multipleSelectClick'];
    this.state = {
      dateFilter: { ...EMPTY_FILE_DATE_FILTER },
      fileTypeFilter: [],
      // the counters in the footer: 'all', 'dirs' or 'files'
      kindFilter: FILE_KIND_FILTER.all,
    };
    this.kindFilteredCache = null;
    this.filteredNodesCache = null;
    // the last files shown: they stay, blurred, while a folder is opening
    this.shownNodes = [];
  }

  componentDidMount() {
    this.rememberShownNodes();
    this.accelerators();
    this.focusItem();

    this.fileExplorerBodyWrapper = document.getElementById(
      this.fileExplorerBodyWrapperId
    );
  }

  componentDidUpdate(prevProps) {
    const { currentBrowsePath, deviceType, directoryLists } = this.props;
    const { kindFilter } = this.state;

    // the new folder starts from its top, not from where the previous was
    if (
      isFolderWaiting(prevProps.directoryLists[deviceType]) &&
      !isFolderWaiting(directoryLists[deviceType])
    ) {
      this.fileExplorerBodyWrapper?.scrollTo?.({ top: 0, behavior: 'auto' });
    }

    this.rememberShownNodes();

    // another folder starts with everything shown: with "files only" its
    // sub-folders could not be opened
    if (
      kindFilter !== FILE_KIND_FILTER.all &&
      prevProps.currentBrowsePath[deviceType] !== currentBrowsePath[deviceType]
    ) {
      // eslint-disable-next-line react/no-did-update-set-state
      this.setState({ kindFilter: FILE_KIND_FILTER.all });
    }
  }

  componentWillUnmount() {
    hotkeys.unbind(this.fileExplorerKeymapString);
  }

  rememberShownNodes = () => {
    const { deviceType, directoryLists } = this.props;

    if (!isFolderWaiting(directoryLists[deviceType])) {
      this.shownNodes = this.getFilteredNodes(directoryLists[deviceType].nodes);
    }
  };

  focusItem = () => {
    const { deviceType } = this.props;

    if (FILE_EXPLORER_DEFAULT_FOCUSSED_DEVICE_TYPE === deviceType) {
      document.getElementById(this.fileExplorerBodyWrapperId).focus();
    }
  };

  accelerators = () => {
    const keymapActionsList = {
      newFolder: this.acceleratorNewFolder,
      copy: this.acceleratorCreateAction,
      copyToQueue: this.acceleratorCreateAction,
      paste: this.acceleratorCreateAction,
      delete: this.acceleratorCreateAction,
      refresh: this.acceleratorCreateAction,
      up: this.acceleratorCreateAction,
      selectAll: this.acceleratorCreateAction,
      rename: this.acceleratorRename,
      open: this.acceleratorCreateAction,
      fileExplorerTabSwitch: this.acceleratorFileExplorerTabSwitch,
      navigationRight: this.acceleratorCreateAction,
      navigationLeft: this.acceleratorCreateAction,
      navigationUp: this.acceleratorCreateAction,
      navigationDown: this.acceleratorCreateAction,
      multipleSelectLeft: this.acceleratorCreateAction,
      multipleSelectRight: this.acceleratorCreateAction,
      multipleSelectUp: this.acceleratorCreateAction,
      multipleSelectDown: this.acceleratorCreateAction,
    };

    this.fileExplorerKeymapString = Object.keys(fileExplorerKeymaps).reduce(
      (accumulator, currentKey) => {
        const itemCurrentKey = fileExplorerKeymaps[currentKey].keys;

        if (this.acceleratorIgnoreList.indexOf(currentKey) !== -1) {
          return accumulator;
        }

        if (undefinedOrNull(accumulator) || accumulator.trim() === '') {
          return itemCurrentKey.join(', ');
        }

        return `${accumulator}, ${itemCurrentKey.join(', ')}`;
      },
      ''
    );

    hotkeys(this.fileExplorerKeymapString, (event, handler) => {
      Object.keys(fileExplorerKeymaps).map((a) => {
        const item = fileExplorerKeymaps[a].keys;

        if (
          undefinedOrNull(keymapActionsList[a]) ||
          undefinedOrNull(item) ||
          item.indexOf(handler.key) === -1
        ) {
          return null;
        }

        if (this.acceleratorIgnoreList.indexOf(a) !== -1) {
          return null;
        }

        /* We check if there are any overlays and whether the file explorer is in focus else not fire keymapactions */
        if (!isFileExplorerOnFocus()) {
          return null;
        }

        if (
          event.target?.matches?.('input, textarea, [contenteditable="true"]')
        ) {
          return null;
        }

        return keymapActionsList[a](event, a);
      });
    });
  };

  acceleratorNewFolder = (event) => {
    const { onAcceleratorActivation, deviceType } = this.props;

    onAcceleratorActivation({
      type: 'newFolder',
      data: {
        event,
        tableData: this.tableData(),
        deviceType,
      },
    });
  };

  acceleratorRename = (event) => {
    const { onAcceleratorActivation, deviceType } = this.props;

    onAcceleratorActivation({
      type: 'rename',
      data: {
        event,
        tableData: this.tableData(),
        deviceType,
      },
    });
  };

  acceleratorFileExplorerTabSwitch = (
    event,
    type,
    toggle = true,
    preserveInteractiveFocus = false
  ) => {
    const { onFocussedFileExplorerDeviceType, deviceType } = this.props;
    let _focussedFileExplorerDeviceType = null;

    if (toggle) {
      this.focussedFileExplorerDeviceTypeCached = toggleFileExplorerDeviceType(
        this.focussedFileExplorerDeviceTypeCached,
        DEVICE_TYPE
      );

      _focussedFileExplorerDeviceType =
        this.focussedFileExplorerDeviceTypeCached;
    } else {
      _focussedFileExplorerDeviceType = deviceType;
    }

    if (
      !preserveInteractiveFocus &&
      `${FILE_EXPLORER_BODY_WRAPPER_ID}-${_focussedFileExplorerDeviceType}` ===
        this.fileExplorerBodyWrapperId
    ) {
      document.getElementById(this.fileExplorerBodyWrapperId).focus();
    }

    onFocussedFileExplorerDeviceType(toggle, _focussedFileExplorerDeviceType);
  };

  acceleratorCreateAction = (event, type) => {
    const { onAcceleratorActivation, deviceType } = this.props;

    onAcceleratorActivation({
      type,
      data: {
        event,
        deviceType,
        tableData: this.tableData(),
      },
    });
  };

  tableData = () => {
    const { deviceType, currentBrowsePath, directoryLists } = this.props;

    return {
      path: currentBrowsePath[deviceType],
      directoryLists: this.getFilteredDirectoryList(directoryLists[deviceType]),
    };
  };

  // what the date and type filters let through: the counters show these
  getBaseFilteredNodes = (sourceNodes) => {
    const { directoryLists, deviceType } = this.props;
    const { dateFilter, fileTypeFilter } = this.state;
    const nodes = sourceNodes || directoryLists[deviceType].nodes;
    const fileTypeFilterKey = fileTypeFilter.join('|');

    if (
      this.filteredNodesCache?.sourceNodes === nodes &&
      this.filteredNodesCache?.field === dateFilter.field &&
      this.filteredNodesCache?.from === dateFilter.from &&
      this.filteredNodesCache?.to === dateFilter.to &&
      this.filteredNodesCache?.fileTypeFilterKey === fileTypeFilterKey
    ) {
      return this.filteredNodesCache.result;
    }

    const dateFilteredNodes = filterFileNodesByDate(nodes, dateFilter);
    const result = filterFileNodesByType(dateFilteredNodes, fileTypeFilter);

    this.filteredNodesCache = {
      sourceNodes: nodes,
      field: dateFilter.field,
      from: dateFilter.from,
      to: dateFilter.to,
      fileTypeFilterKey,
      result,
    };

    return result;
  };

  // and then only folders or only files, as chosen in the footer
  getFilteredNodes = (sourceNodes) => {
    const { kindFilter } = this.state;
    const base = this.getBaseFilteredNodes(sourceNodes);

    if (kindFilter === FILE_KIND_FILTER.all) {
      return base;
    }

    if (
      this.kindFilteredCache?.base === base &&
      this.kindFilteredCache?.kindFilter === kindFilter
    ) {
      return this.kindFilteredCache.result;
    }

    const wantFolders = kindFilter === FILE_KIND_FILTER.dirs;
    const result = base.filter(
      (node) => Boolean(node.isFolder) === wantFolders
    );

    this.kindFilteredCache = { base, kindFilter, result };

    return result;
  };

  handleKindFilterChange = (kindFilter) => {
    const { kindFilter: current } = this.state;

    if (kindFilter !== current) {
      this.applyViewFilter({ kindFilter });
    }
  };

  getFilteredDirectoryList = (directoryList) => ({
    ...directoryList,
    nodes: this.getFilteredNodes(directoryList.nodes),
  });

  getFilteredDirectoryLists = () => {
    const { directoryLists, deviceType } = this.props;

    return {
      ...directoryLists,
      [deviceType]: this.getFilteredDirectoryList(directoryLists[deviceType]),
    };
  };

  handleDateFilterChange = (dateFilter) => {
    this.applyViewFilter({ dateFilter });
  };

  handleFileTypeFilterChange = (fileTypeFilter) => {
    this.applyViewFilter({ fileTypeFilter });
  };

  applyViewFilter = (nextFilterState) => {
    const { deviceType, onSelectAllClick } = this.props;

    this.filteredNodesCache = null;
    this.kindFilteredCache = null;
    this.setState(nextFilterState, () => {
      // A hidden selection must never be transferred or deleted by surprise.
      onSelectAllClick(deviceType, { target: { checked: false } }, []);
      this.fileExplorerBodyWrapper?.scrollTo?.({ top: 0, behavior: 'auto' });
    });
  };

  getFileTypeOptions = () => {
    const { directoryLists, deviceType } = this.props;
    const { dateFilter, fileTypeFilter } = this.state;
    const { nodes } = directoryLists[deviceType];

    // Runs on every render (selection, transfer progress...): cache it so the
    // O(n) scan + O(k log k) sort only happens when its inputs change.
    if (
      this.fileTypeOptionsCache?.sourceNodes === nodes &&
      this.fileTypeOptionsCache?.dateFilter === dateFilter &&
      this.fileTypeOptionsCache?.fileTypeFilter === fileTypeFilter
    ) {
      return this.fileTypeOptionsCache.result;
    }

    const dateFilteredNodes = filterFileNodesByDate(nodes, dateFilter);
    const result = getFileTypeOptions(dateFilteredNodes, fileTypeFilter);

    this.fileTypeOptionsCache = {
      sourceNodes: nodes,
      dateFilter,
      fileTypeFilter,
      result,
    };

    return result;
  };

  handleSelectAllVisible = (deviceType, event) => {
    const { onSelectAllClick } = this.props;

    onSelectAllClick(deviceType, event, this.getFilteredNodes());
  };

  handleTableClickVisible = (path, deviceType, event, selectionIntent) => {
    const { onTableClick } = this.props;

    onTableClick(
      path,
      deviceType,
      event,
      selectionIntent,
      this.getFilteredNodes()
    );
  };

  handleEmptyAreaClick = (event) => {
    const { deviceType, directoryLists, onSelectAllClick } = this.props;

    if (
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey
    ) {
      return;
    }

    if (
      event.target?.closest?.(
        '[data-file-explorer-item="true"], [data-file-explorer-row="true"], [role="button"], button, input, a, thead'
      )
    ) {
      return;
    }

    if (directoryLists[deviceType]?.queue?.selected?.length > 0) {
      onSelectAllClick(deviceType, { target: { checked: false } }, []);
    }
  };

  handleTableKeyDown = (event) => {
    if (event.key !== 'Escape') {
      return;
    }

    if (event.target?.matches?.('input, textarea, [contenteditable="true"]')) {
      return;
    }

    const { deviceType, directoryLists, onSelectAllClick } = this.props;

    if (directoryLists[deviceType]?.queue?.selected?.length > 0) {
      event.preventDefault();
      onSelectAllClick(deviceType, { target: { checked: false } }, []);
    }
  };

  isExternalFileDragged = (event) => {
    const dt = event.dataTransfer;

    return (
      dt.types &&
      (dt.types.indexOf
        ? dt.types.indexOf('Files') !== -1
        : dt.types.contains('Files'))
    );
  };

  _handleOnDragOver = (event) => {
    const { deviceType, onFilesDragOver } = this.props;

    // if an extenal file is being dragged into the screen
    // then do not activate the local pane
    // because local files can only to be transferred to a mtp device
    if (this.isExternalFileDragged(event)) {
      if (deviceType === DEVICE_TYPE.local) {
        return false;
      }
    }

    onFilesDragOver(event, {
      destinationDeviceType: deviceType,
    });
  };

  _handleOnDragEnd = (event) => {
    const { deviceType, onFilesDragEnd } = this.props;

    // if an extenal file is being dragged into the screen
    // then do not activate the local pane
    // because local files can only to be transferred to a mtp device
    if (this.isExternalFileDragged(event)) {
      if (deviceType === DEVICE_TYPE.local) {
        return false;
      }
    }

    onFilesDragEnd(event, {
      destinationDeviceType: deviceType,
    });
  };

  _handleOnDrop = (event) => {
    event.preventDefault();

    const { deviceType, onFilesDrop } = this.props;

    onFilesDrop(event, {
      destinationDeviceType: deviceType,
      externalFiles: event?.dataTransfer?.files ?? [],
    });
  };

  _handleExternalFileDragLeave = (event) => {
    event.preventDefault();
    const { deviceType, onExternalFileDragLeave } = this.props;

    if (this.isExternalFileDragged(event)) {
      if (deviceType === DEVICE_TYPE.local) {
        return false;
      }

      // prevent dragleave being fired when hovering a child element
      const rect = this.fileExplorerBodyWrapper.getBoundingClientRect();

      if (
        event.clientY < rect.top ||
        event.clientY >= rect.bottom ||
        event.clientX < rect.left ||
        event.clientX >= rect.right
      ) {
        onExternalFileDragLeave(event, { deviceType });
      }
    }

    return false;
  };

  render() {
    const {
      classes: styles,
      deviceType,
      currentBrowsePath,
      onHoverDropZoneActivate,
      filesDrag, // eslint-disable-line no-unused-vars
      onContextMenuClick,
      onBreadcrumbPathClick,
      isStatusBarEnabled,
      fileTransferClipboard,
      fileTransferProgress,
      mtpDevice,
      appLanguage,
      appThemeMode,
      searchStorageId,
      searchIgnoreHidden,
      folderAccess,
      onSearchResultOpen,
      onPaste,
      ...parentProps
    } = this.props;
    const { directoryLists } = this.props;
    const { dateFilter, fileTypeFilter, kindFilter } = this.state;
    const isWaiting =
      deviceType === DEVICE_TYPE.mtp &&
      Boolean(mtpDevice?.isAvailable) &&
      isFolderWaiting(directoryLists[deviceType]);
    const filteredDirectoryLists = isWaiting
      ? {
          ...directoryLists,
          [deviceType]: {
            ...directoryLists[deviceType],
            nodes: this.shownNodes,
          },
        }
      : this.getFilteredDirectoryLists();

    const _eventTarget = 'tableWrapperTarget';

    return (
      <Paper
        onClick={(event) => {
          const preserveInteractiveFocus = Boolean(
            event.target?.closest?.(
              'input, textarea, button, [contenteditable="true"], [role="combobox"], [role="option"]'
            )
          );

          this.acceleratorFileExplorerTabSwitch(
            event,
            'fileExplorerTabSwitch',
            false,
            preserveInteractiveFocus
          );
        }}
        className={styles.root}
        elevation={0}
        square
      >
        {/* outside the scroll area: the scrollbar starts below it */}
        <FileExplorerSearchBar
          rootPath={currentBrowsePath[deviceType]}
          rootNodes={directoryLists[deviceType].nodes}
          deviceType={deviceType}
          storageId={searchStorageId}
          ignoreHidden={searchIgnoreHidden}
          folderAccess={folderAccess}
          mtpDevice={mtpDevice}
          fileTransferProgress={fileTransferProgress}
          appLanguage={appLanguage}
          appThemeMode={appThemeMode}
          onOpenResult={onSearchResultOpen}
          dateFilter={dateFilter}
          creationDateAvailable={deviceType === DEVICE_TYPE.local}
          onDateFilterChange={this.handleDateFilterChange}
          fileTypeFilter={fileTypeFilter}
          fileTypeOptions={this.getFileTypeOptions()}
          onFileTypeFilterChange={this.handleFileTypeFilterChange}
        />
        <div
          tabIndex={-1}
          id={this.fileExplorerBodyWrapperId}
          className={classNames(styles.tableWrapper, {
            [`onHoverDropZone`]: onHoverDropZoneActivate(deviceType),
            [styles.tableWrapperWaiting]: isWaiting,
          })}
          onClick={this.handleEmptyAreaClick}
          onKeyDown={this.handleTableKeyDown}
          onContextMenu={(event) =>
            onContextMenuClick(event, {}, { ...this.tableData() }, _eventTarget)
          }
          onDragOver={this._handleOnDragOver}
          onDragEnd={this._handleOnDragEnd}
          onDrop={this._handleOnDrop}
          onDragLeave={this._handleExternalFileDragLeave}
        >
          <FileExplorerTableBodyRender
            getTableData={this.tableData}
            scrollContainerId={this.fileExplorerBodyWrapperId}
            deviceType={deviceType}
            currentBrowsePath={currentBrowsePath}
            onContextMenuClick={onContextMenuClick}
            mtpDevice={mtpDevice}
            appLanguage={appLanguage}
            folderAccess={folderAccess}
            {...parentProps}
            directoryLists={filteredDirectoryLists}
            onSelectAllClick={this.handleSelectAllVisible}
            onTableClick={this.handleTableClickVisible}
          />
        </div>
        {deviceType === DEVICE_TYPE.mtp && (
          <FolderLoadingVeil
            active={isWaiting}
            label={translate(appLanguage, 'Loading…')}
          />
        )}
        <FileExplorerTableFooterRender
          deviceType={deviceType}
          currentBrowsePath={currentBrowsePath}
          onBreadcrumbPathClick={onBreadcrumbPathClick}
          isStatusBarEnabled={isStatusBarEnabled}
          countedNodes={this.getBaseFilteredNodes(
            directoryLists[deviceType].nodes
          )}
          loading={directoryLists[deviceType].loading}
          kindFilter={kindFilter}
          onKindFilterChange={this.handleKindFilterChange}
          fileTransferClipboard={fileTransferClipboard}
          fileTransferProgress={fileTransferProgress}
          mtpDevice={mtpDevice}
          appLanguage={appLanguage}
          onPaste={onPaste}
        />
      </Paper>
    );
  }
}

export default withStyles(styles)(FileExplorerBodyRender);
