import { ipcRenderer } from 'electron';
import React, { Component } from 'react';
import { withStyles } from '@material-ui/core/styles';
import { connect } from 'react-redux';
import { bindActionCreators } from 'redux';
import { styles } from './styles';
import { withReducer } from '../../store/reducers/withReducer';
import reducers from './reducers';
import { makeCommonSettings, makeEnablePrereleaseUpdates } from './selectors';
import {
  setFilesPreprocessingBeforeTransfer,
  fileExplorerListingType,
  freshInstall,
  hideHiddenFiles,
  selectMtpMode,
  setCommonSettings,
  toggleSettings,
} from './actions';
import { reloadDirList } from '../HomePage/actions';
import {
  makeCurrentBrowsePath,
  makeMtpStoragesList,
} from '../HomePage/selectors';
import SettingsDialog from './components/SettingsDialog';
import { checkIf } from '../../utils/checkIf';
import { FILE_TRANSFER_DIRECTION } from '../../enums';
import { IpcEvents } from '../../services/ipc-events/IpcEventType';

class Settings extends Component {
  _handleDialogBoxCloseBtnClick = ({ confirm = false }) => {
    const { freshInstall } = this.props;

    this._handleToggleSettings(confirm);

    if (freshInstall !== 0) {
      this._handleFreshInstall();
    }
  };

  _handleFreshInstall = () => {
    const { actionCreateFreshInstall } = this.props;

    actionCreateFreshInstall({ isFreshInstall: 0 });
  };

  _handleToggleSettings = (confirm) => {
    const { actionCreateToggleSettings } = this.props;

    actionCreateToggleSettings(confirm);
  };

  _handleHiddenFilesChange = (event, value, deviceType) => {
    const {
      actionCreateHideHiddenFiles,
      actionCreateReloadDirList,
      currentBrowsePath,
    } = this.props;

    actionCreateHideHiddenFiles({ value }, deviceType);
    actionCreateReloadDirList({
      filePath: currentBrowsePath[deviceType],
      ignoreHidden: value,
      deviceType,
    });
  };

  _handleFileExplorerListingType = (event, value, deviceType) => {
    const { actionCreateFileExplorerListingType } = this.props;

    actionCreateFileExplorerListingType({ value }, deviceType);
  };

  _handleEnableBackgroundAutoUpdateChange = (event, value, deviceType) => {
    this._handleSetCommonSettingsChange(
      {
        key: 'enableBackgroundAutoUpdate',
        value,
      },
      deviceType
    );
  };

  _handleAutoUpdateCheckChange = (event, value, deviceType) => {
    this._handleSetCommonSettingsChange(
      {
        key: 'enableAutoUpdateCheck',
        value,
      },
      deviceType
    );
  };

  _handlePrereleaseUpdatesChange = (event, value, deviceType) => {
    this._handleSetCommonSettingsChange(
      {
        key: 'enablePrereleaseUpdates',
        value,
      },
      deviceType
    );
  };

  _handleAnalyticsChange = (event, value, deviceType) => {
    this._handleSetCommonSettingsChange(
      {
        key: 'enableAnalytics',
        value,
      },
      deviceType
    );
  };

  _handleStatusBarChange = (event, value, deviceType) => {
    this._handleSetCommonSettingsChange(
      {
        key: 'enableStatusBar',
        value,
      },
      deviceType
    );
  };

  _handleSetAppThemeModeChange = (event, value, deviceType) => {
    this._handleSetCommonSettingsChange(
      {
        key: 'appThemeMode',
        value,
      },
      deviceType
    );
  };

  _handleAppLanguageChange = (event, value, deviceType) => {
    this._handleSetCommonSettingsChange(
      {
        key: 'appLanguage',
        value,
        onSuccess: () => ipcRenderer.send(IpcEvents.APP_LANGUAGE_CHANGED),
      },
      deviceType
    );
  };

  _handleAppFontFamilyChange = (event, value, deviceType) => {
    this._handleSetCommonSettingsChange(
      {
        key: 'appFontFamily',
        value,
      },
      deviceType
    );
  };

  _handleAppUiScaleChange = (event, value, deviceType) => {
    this._handleSetCommonSettingsChange(
      {
        key: 'appUiScale',
        value,
      },
      deviceType
    );
  };

  _handleAppAccentColorChange = (event, value, deviceType) => {
    this._handleSetCommonSettingsChange(
      {
        key: 'appAccentColor',
        value,
      },
      deviceType
    );
  };

  _handleAppColorStyleChange = (event, value, deviceType) => {
    this._handleSetCommonSettingsChange(
      {
        key: 'appColorStyle',
        value,
      },
      deviceType
    );
  };

  _handleAppHighContrastChange = (event, value, deviceType) => {
    this._handleSetCommonSettingsChange(
      {
        key: 'appHighContrast',
        value,
      },
      deviceType
    );
  };

  _handleAppMenuStyleChange = (event, value, deviceType) => {
    this._handleSetCommonSettingsChange(
      {
        key: 'appMenuStyle',
        value,
      },
      deviceType
    );
  };

  _handleShowLocalPaneChange = (event, value, deviceType) => {
    this._handleSetCommonSettingsChange(
      {
        key: 'showLocalPane',
        value,
      },
      deviceType
    );
  };

  _handleShowLocalPaneOnLeftSideChange = (event, value, deviceType) => {
    this._handleSetCommonSettingsChange(
      {
        key: 'showLocalPaneOnLeftSide',
        value,
      },
      deviceType
    );
  };

  _handleShowDirectoriesFirstChange = (event, value, deviceType) => {
    this._handleSetCommonSettingsChange(
      {
        key: 'showDirectoriesFirst',
        value,
      },
      deviceType
    );
  };

  _handleEnableUsbHotplug = (event, value, deviceType) => {
    this._handleSetCommonSettingsChange(
      {
        key: 'enableUsbHotplug',
        value,
      },
      deviceType
    );
  };

  _handleFilesPreprocessingBeforeTransferChange = (event, value, direction) => {
    const { actionCreateSetFilesPreprocessingBeforeTransfer } = this.props;

    checkIf(direction, 'string');
    checkIf(direction, 'inObjectValues', FILE_TRANSFER_DIRECTION);

    actionCreateSetFilesPreprocessingBeforeTransfer({ value, direction });
  };

  _handleMtpModeChange = (event, value, deviceType) => {
    const { actionCreateSelectMtpMode } = this.props;

    actionCreateSelectMtpMode({ value }, deviceType);
  };

  _handleSetCommonSettingsChange = ({ key, value, onSuccess }, deviceType) => {
    const { actionSetCommonSettings } = this.props;

    actionSetCommonSettings({ key, value, onSuccess }, deviceType);
  };

  render() {
    const {
      freshInstall,
      toggleSettings,
      classes: styles,
      enablePrereleaseUpdates,
      ...parentProps
    } = this.props;
    // the welcome dialog greets new users; settings open only when asked
    const showSettings = Boolean(toggleSettings);

    return (
      <SettingsDialog
        open={showSettings}
        freshInstall={freshInstall}
        toggleSettings={toggleSettings}
        styles={styles}
        enablePrereleaseUpdates={enablePrereleaseUpdates}
        onAnalyticsChange={this._handleAnalyticsChange}
        onHiddenFilesChange={this._handleHiddenFilesChange}
        onFileExplorerListingType={this._handleFileExplorerListingType}
        onDialogBoxCloseBtnClick={this._handleDialogBoxCloseBtnClick}
        onAutoUpdateCheckChange={this._handleAutoUpdateCheckChange}
        onEnableBackgroundAutoUpdateChange={
          this._handleEnableBackgroundAutoUpdateChange
        }
        onPrereleaseUpdatesChange={this._handlePrereleaseUpdatesChange}
        onStatusBarChange={this._handleStatusBarChange}
        onAppThemeModeChange={this._handleSetAppThemeModeChange}
        onAppLanguageChange={this._handleAppLanguageChange}
        onAppFontFamilyChange={this._handleAppFontFamilyChange}
        onAppUiScaleChange={this._handleAppUiScaleChange}
        onAppAccentColorChange={this._handleAppAccentColorChange}
        onAppColorStyleChange={this._handleAppColorStyleChange}
        onAppHighContrastChange={this._handleAppHighContrastChange}
        onAppMenuStyleChange={this._handleAppMenuStyleChange}
        onShowLocalPaneChange={this._handleShowLocalPaneChange}
        onShowLocalPaneOnLeftSideChange={
          this._handleShowLocalPaneOnLeftSideChange
        }
        onShowDirectoriesFirstChange={this._handleShowDirectoriesFirstChange}
        onFilesPreprocessingBeforeTransferChange={
          this._handleFilesPreprocessingBeforeTransferChange
        }
        onMtpModeChange={this._handleMtpModeChange}
        onEnableUsbHotplug={this._handleEnableUsbHotplug}
        {...parentProps}
      />
    );
  }
}

const mapDispatchToProps = (dispatch, _) =>
  bindActionCreators(
    {
      actionCreateToggleSettings: (data) => (_, __) => {
        dispatch(toggleSettings(data));
      },

      actionCreateFreshInstall: (data) => (_, getState) => {
        dispatch(freshInstall({ ...data }, getState));
      },

      actionCreateHideHiddenFiles:
        ({ ...data }, deviceType) =>
        (_, getState) => {
          dispatch(hideHiddenFiles({ ...data }, deviceType, getState));
        },

      actionCreateSetFilesPreprocessingBeforeTransfer:
        ({ ...data }) =>
        (_, getState) => {
          dispatch(setFilesPreprocessingBeforeTransfer({ ...data }, getState));
        },

      actionCreateFileExplorerListingType:
        ({ ...data }, deviceType) =>
        (_, getState) => {
          dispatch(fileExplorerListingType({ ...data }, deviceType, getState));
        },

      actionCreateSelectMtpMode:
        ({ value }, deviceType) =>
        (_, getState) => {
          checkIf(value, 'string');
          checkIf(deviceType, 'string');

          dispatch(
            selectMtpMode({ value, reportEvent: true }, deviceType, getState)
          );
        },

      actionSetCommonSettings:
        ({ key, value, onSuccess }, deviceType) =>
        (_, getState) => {
          dispatch(
            setCommonSettings({ key, value, onSuccess }, deviceType, getState)
          );
        },

      actionCreateReloadDirList:
        ({ filePath, ignoreHidden, deviceType }) =>
        (_, getState) => {
          checkIf(filePath, 'string');
          checkIf(ignoreHidden, 'boolean');
          checkIf(getState, 'function');
          checkIf(deviceType, 'string');

          dispatch(
            reloadDirList(
              {
                filePath,
                ignoreHidden,
                deviceType,
              },
              getState
            )
          );
        },
    },
    dispatch
  );

const mapStateToProps = (state, _) => {
  const commonSettings = makeCommonSettings(state);

  return {
    currentBrowsePath: makeCurrentBrowsePath(state),
    mtpStoragesList: makeMtpStoragesList(state),
    ...commonSettings,
    enablePrereleaseUpdates: makeEnablePrereleaseUpdates(state),
  };
};

export default withReducer(
  'Settings',
  reducers
)(connect(mapStateToProps, mapDispatchToProps)(withStyles(styles)(Settings)));
