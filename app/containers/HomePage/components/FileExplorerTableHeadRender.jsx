import React, { PureComponent } from 'react';
import classNames from 'classnames';
import { withStyles } from '@material-ui/core/styles';
import TableCell from '@material-ui/core/TableCell';
import TableHead from '@material-ui/core/TableHead';
import TableRow from '@material-ui/core/TableRow';
import Tooltip from '@material-ui/core/Tooltip';
import SlotText from '../../../components/SlotText';
import { formatStorageSize } from '../../../helpers/diskSpace';
import { selectionTone } from '../../../helpers/selectionSummary';
import MaterialSymbol from '../../../components/m3/MaterialSymbol';
import { styles } from '../styles/FileExplorerTableHeadRender';
import { translate } from '../../../i18n';
import SelectionCheckbox from '../../../components/SelectionCheckbox';

const rows = [
  { id: 'name', label: 'Name', icon: 'sort_by_alpha' },
  { id: 'size', label: 'Size', icon: 'data_usage' },
  // for legacy kernel it is date added while for kalam kernel it is modified time
  { id: 'dateAdded', label: 'Date', icon: 'calendar_today' },
  { id: 'extension', label: 'Type', icon: 'category' },
];

// Sorting as a Material 3 Expressive connected button group: the active
// button shows the direction arrow (click again to reverse it); switching
// field moves the arrow, with width, shape and rotation all animated.
class FileExplorerTableHeadRender extends PureComponent {
  createSortHandler = (property) => (event) => {
    const { onRequestSort } = this.props;

    onRequestSort(property, event);
  };

  renderSelection(t) {
    const { selection, appLanguage, classes: styles } = this.props;

    if (!selection) return null;

    const { count, files, folders, known, bytes } = selection;
    const partial = known < count;
    const size = formatStorageSize(bytes, appLanguage, { precise: true });
    const fileLabel = files === 1 ? t('file') : t('files');
    const folderLabel = folders === 1 ? t('folder') : t('folders');
    const items = [
      files && `${files} ${fileLabel}`,
      folders && `${folders} ${folderLabel}`,
    ]
      .filter(Boolean)
      .join(', ');
    let sizeLabel = size;
    let unit = fileLabel;

    if (folders) unit = files ? t('items') : folderLabel;
    if (partial) {
      sizeLabel = known
        ? t('At least {size}', { size })
        : t('Size unavailable');
      sizeLabel += `. ${t('Folder contents and unknown sizes are excluded.')}`;
    }

    const description = t('Selection: {items}. {size}', {
      items,
      size: sizeLabel,
    });

    return (
      <Tooltip title={description}>
        <span className={styles.summary} role="status" aria-atomic="true">
          <span className={styles.srOnly}>{description}</span>
          <span
            aria-hidden="true"
            className={classNames(
              styles.chip,
              styles[selectionTone(count, [10, 100, 500])]
            )}
          >
            <MaterialSymbol name="check_circle" size={17} fill={1} />
            <SlotText text={count} />
            <span className={styles.unit}>{unit}</span>
          </span>
          <span
            aria-hidden="true"
            className={classNames(
              styles.chip,
              styles[selectionTone(bytes, [100e6, 1e9, 5e9])]
            )}
          >
            <MaterialSymbol
              name="hard_drive"
              size={17}
              className={styles.sizeIcon}
            />
            {known ? (
              <>
                {partial && '≥'}
                {size}
              </>
            ) : (
              '—'
            )}
          </span>
        </span>
      </Tooltip>
    );
  }

  render() {
    const {
      classes: styles,
      onSelectAllClick,
      order,
      orderBy,
      selection,
      rowCount,
      hideColList,
      multiSelectMode,
      appLanguage,
    } = this.props;
    const t = (key, values) => translate(appLanguage, key, values);
    const visibleRows = rows.filter((row) => hideColList.indexOf(row.id) < 0);
    const numSelected = selection?.count || 0;

    return (
      <TableHead>
        <TableRow>
          <TableCell
            colSpan={visibleRows.length + (multiSelectMode ? 1 : 0)}
            padding="none"
            className={styles.tableHeadCell}
          >
            <div
              className={classNames(
                styles.bar,
                selection && styles.hasSelection
              )}
            >
              {multiSelectMode && (
                <SelectionCheckbox
                  indeterminate={numSelected > 0 && numSelected < rowCount}
                  checked={rowCount > 0 && numSelected === rowCount}
                  onChange={onSelectAllClick}
                  inputProps={{ 'aria-label': t('Select All') }}
                />
              )}
              <span className={styles.caption}>{t('Sort by')}</span>
              <div
                className={styles.group}
                role="group"
                aria-label={t('Sort by')}
              >
                {visibleRows.map((row) => {
                  const active = orderBy === row.id;
                  const descending = active && order === 'desc';

                  return (
                    <button
                      key={row.id}
                      type="button"
                      aria-pressed={active}
                      aria-label={
                        active
                          ? t('{field}, {direction}. Click to reverse', {
                              field: t(row.label),
                              direction: descending
                                ? t('descending')
                                : t('ascending'),
                            })
                          : t('Sort by {field}', { field: t(row.label) })
                      }
                      className={classNames(styles.button, {
                        [styles.buttonActive]: active,
                      })}
                      onClick={this.createSortHandler(row.id)}
                    >
                      <span className={styles.sortLabel}>{t(row.label)}</span>
                      <span className={styles.sortIcon} title={t(row.label)}>
                        <MaterialSymbol name={row.icon} size={18} />
                      </span>
                      <span
                        className={classNames(styles.arrow, {
                          [styles.arrowShown]: active,
                          [styles.arrowDown]: descending,
                        })}
                        aria-hidden="true"
                      >
                        <MaterialSymbol
                          name="arrow_upward"
                          size={18}
                          weight={500}
                        />
                      </span>
                    </button>
                  );
                })}
              </div>
              {this.renderSelection(t)}
            </div>
          </TableCell>
        </TableRow>
      </TableHead>
    );
  }
}

export default withStyles(styles)(FileExplorerTableHeadRender);
