import { createSelector } from 'reselect';
import { initialState } from './reducers';
import { getAppThemeMode } from '../../helpers/theme';
import { isPrereleaseVersion } from '../../utils/funcs';
import { normalizeFavoriteFolders } from '../../helpers/favoriteFolders';

const make = (state, _) => (state ? state.Settings : {});

export const makeFreshInstall = createSelector(make, (state) =>
  state ? state.freshInstall : initialState.freshInstall
);

export const makeOnboarding = createSelector(make, (state) =>
  state ? state.onboarding : initialState.onboarding
);

export const makeToggleSettings = createSelector(make, (state) =>
  state ? state.toggleSettings : initialState.toggleSettings
);

export const makeHideHiddenFiles = createSelector(make, (state) =>
  state ? state.hideHiddenFiles : initialState.hideHiddenFiles
);

export const makeFileExplorerListingType = createSelector(make, (state) =>
  state ? state.fileExplorerListingType : initialState.fileExplorerListingType
);

export const makeEnableAutoUpdateCheck = createSelector(make, (state) =>
  state ? state.enableAutoUpdateCheck : initialState.enableAutoUpdateCheck
);

export const makeEnableBackgroundAutoUpdate = createSelector(make, (state) =>
  state
    ? state.enableBackgroundAutoUpdate
    : initialState.enableBackgroundAutoUpdate
);

export const makeEnablePrereleaseUpdates = createSelector(make, (state) => {
  const isPrerelease = isPrereleaseVersion();

  if (isPrerelease) {
    return true;
  }

  return state
    ? state.enablePrereleaseUpdates
    : initialState.enablePrereleaseUpdates;
});

export const makeEnableAnalytics = createSelector(make, (state) =>
  state ? state.enableAnalytics : initialState.enableAnalytics
);

export const makeEnableStatusBar = createSelector(make, (state) =>
  state ? state.enableStatusBar : initialState.enableStatusBar
);

// returns the app theme mode setting value (light, dark, auto)
export const makeAppThemeModeSettings = createSelector(make, (state) =>
  state ? state.appThemeMode : initialState.appThemeMode
);

export const makeAppLanguage = createSelector(make, (state) =>
  state ? state.appLanguage : initialState.appLanguage
);

export const makeFolderAccess = createSelector(make, (state) =>
  state ? state.folderAccess : initialState.folderAccess
);

export const makeDeveloperMode = createSelector(make, (state) =>
  state ? Boolean(state.developerMode) : initialState.developerMode
);

export const makeAppUiScale = createSelector(make, (state) =>
  state ? state.appUiScale ?? initialState.appUiScale : initialState.appUiScale
);

export const makeAppFontFamily = createSelector(make, (state) =>
  state ? state.appFontFamily : initialState.appFontFamily
);

export const makePhotoBackupFolder = createSelector(make, (state) =>
  state ? state.photoBackupFolder : initialState.photoBackupFolder
);

export const makeAppAccentColor = createSelector(make, (state) =>
  state ? state.appAccentColor : initialState.appAccentColor
);

export const makeAppColorStyle = createSelector(make, (state) =>
  state ? state.appColorStyle : initialState.appColorStyle
);

export const makeAppHighContrast = createSelector(make, (state) =>
  state ? Boolean(state.appHighContrast) : initialState.appHighContrast
);

export const makeAppMenuStyle = createSelector(make, (state) =>
  state ? state.appMenuStyle : initialState.appMenuStyle
);

// returns the app theme mode (light, dark)
export const makeAppThemeMode = createSelector(make, (state) => {
  const theme = state ? state.appThemeMode : initialState.appThemeMode;

  return getAppThemeMode(theme);
});

// returns the selected mtp mode
export const makeMtpMode = createSelector(make, (state) =>
  state ? state.mtpMode : initialState.mtpMode
);

// returns whether USB hotplug is enabled or not
export const makeEnableUsbHotplug = createSelector(make, (state) =>
  state ? state.enableUsbHotplug : initialState.enableUsbHotplug
);

// returns the preprocessing before transfer state
export const makeFilesPreprocessingBeforeTransfer = createSelector(
  make,
  (state) =>
    state
      ? state.filesPreprocessingBeforeTransfer
      : initialState.filesPreprocessingBeforeTransfer
);

export const makeShowLocalPane = createSelector(make, (state) =>
  state ? state.showLocalPane : initialState.showLocalPane
);

export const makeShowLocalPaneOnLeftSide = createSelector(make, (state) =>
  state ? state.showLocalPaneOnLeftSide : initialState.showLocalPaneOnLeftSide
);

export const makeShowDirectoriesFirst = createSelector(make, (state) =>
  state ? state.showDirectoriesFirst : initialState.showDirectoriesFirst
);

// returns the settings key-value pair
export const makeCommonSettings = createSelector(make, (state) => {
  const _state = state ?? {};

  // sanitize settings data
  const _cleanedState = {};

  Object.keys(_state).map((a) => {
    const item = _state[a];

    if (typeof initialState[a] === 'undefined') {
      return;
    }

    _cleanedState[a] = item;

    return _cleanedState;
  });

  return {
    ...initialState,
    ..._cleanedState,
  };
});

export const makeFavoriteFolders = createSelector(make, (state) =>
  normalizeFavoriteFolders(
    state ? state.favoriteFolders : initialState.favoriteFolders
  )
);
