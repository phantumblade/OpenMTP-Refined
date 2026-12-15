import React, { PureComponent } from 'react';
import { withStyles } from '@material-ui/core/styles';
import Table from '@material-ui/core/Table';
import TableBody from '@material-ui/core/TableBody';
import FileExplorerTableHeadRender from './FileExplorerTableHeadRender';
import FileExplorerTableEmptyRowRender from './FileExplorerTableBodyEmptyRender';
import FileExplorerTableBodyGridWrapperRender from './FileExplorerTableBodyGridWrapperRender';
import FileExplorerTableBodyListWrapperRender from './FileExplorerTableBodyListWrapperRender';
import { styles } from '../styles/FileExplorerTableBodyRender';
import { DEVICE_TYPE, FILE_EXPLORER_VIEW_TYPE } from '../../../enums';
import { createSelectionSummary } from '../../../helpers/selectionSummary';

class FileExplorerTableBodyRender extends PureComponent {
  selectionSummary = createSelectionSummary();

  ListingSwitcher = (type = FILE_EXPLORER_VIEW_TYPE.grid) => {
    const { deviceType, directoryLists, tableSort } = this.props;
    const { nodes, order, orderBy } = directoryLists[deviceType];
    const _eventTarget = 'tableCellTarget';

    // eslint-disable-next-line  no-unused-vars
    const { classes, ...parentProps } = this.props;

    switch (type) {
      case FILE_EXPLORER_VIEW_TYPE.list:
        return (
          <FileExplorerTableBodyListWrapperRender
            {...parentProps}
            orderBy={orderBy}
            tableSort={tableSort({
              nodes,
              order,
              orderBy,
            })}
            _eventTarget={_eventTarget}
            selectedPaths={directoryLists[deviceType].queue.selected}
          />
        );

      case FILE_EXPLORER_VIEW_TYPE.grid:
      default:
        return (
          <FileExplorerTableBodyGridWrapperRender
            {...parentProps}
            orderBy={orderBy}
            tableSort={tableSort({
              nodes,
              order,
              orderBy,
            })}
            _eventTarget={_eventTarget}
            selectedPaths={directoryLists[deviceType].queue.selected}
          />
        );
    }
  };

  render() {
    const {
      classes: styles,
      deviceType,
      fileExplorerListingType,
      hideColList,
      currentBrowsePath,
      directoryLists,
      mtpDevice,
      onSelectAllClick,
      onRequestSort,
      onContextMenuClick,
      onIsDraggable,
      onDragStart,
      multiSelectMode,
      onTryConnection,
      appLanguage,
    } = this.props;
    const { nodes, order, orderBy, queue } = directoryLists[deviceType];
    const { selected } = queue;
    const emptyRows = nodes.length < 1;
    const isMtp = deviceType === DEVICE_TYPE.mtp;
    const isMultiSelectMode = multiSelectMode[deviceType];

    return (
      <Table className={styles.table}>
        <FileExplorerTableHeadRender
          selection={this.selectionSummary(nodes, selected)}
          order={order}
          orderBy={orderBy}
          onSelectAllClick={onSelectAllClick.bind(this, deviceType)}
          onRequestSort={onRequestSort.bind(this, deviceType)}
          rowCount={nodes ? nodes.length : 0}
          hideColList={hideColList}
          multiSelectMode={isMultiSelectMode}
          appLanguage={appLanguage}
        />
        <TableBody
          draggable={onIsDraggable(deviceType)}
          onDragStart={(event) => {
            onDragStart(event, {
              sourceDeviceType: deviceType,
            });
          }}
        >
          {emptyRows ? (
            <FileExplorerTableEmptyRowRender
              mtpDevice={mtpDevice}
              isMtp={isMtp}
              currentBrowsePath={currentBrowsePath}
              deviceType={deviceType}
              directoryLists={directoryLists}
              onContextMenuClick={onContextMenuClick}
              onTryConnection={onTryConnection}
              appLanguage={appLanguage}
            />
          ) : (
            this.ListingSwitcher(fileExplorerListingType[deviceType])
          )}
        </TableBody>
      </Table>
    );
  }
}

export default withStyles(styles)(FileExplorerTableBodyRender);
