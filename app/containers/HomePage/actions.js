import prefixer from '../../helpers/reducerPrefixer';
import { throwAlert } from '../Alerts/actions';
import {
  processMtpBuffer,
  processLocalBuffer,
  isNoMtpError,
} from '../../helpers/processBufferOutput';
import { isArraysEqual, isEmpty, undefinedOrNull } from '../../utils/funcs';
import { DEVICE_TYPE, MTP_MODE } from '../../enums';
import { log } from '../../utils/log';
import fileExplorerController from '../../data/file-explorer/controllers/FileExplorerController';
import { checkIf } from '../../utils/checkIf';
import {
  keepPhoneReleasedFromSystemDaemons,
  releasePhoneFromSystemDaemons,
} from '../../helpers/usbOwners';
import { MTP_ERROR } from '../../enums/mtpError';
import { DEVICES_DEFAULT_PATH } from '../../constants';
import { analyticsService } from '../../services/analytics';
import { isTransferPhaseActive } from '../../helpers/fileTransfer';
import { folderLoading, readPhoneFolder } from '../../helpers/folderListing';
import { logTransferEvent } from '../../helpers/fileTransferLogger';
import { settingsStorage } from '../../helpers/storageHelper';
import {
  FOLDER_ACCESS,
  folderAccessStatus,
  hasFullDiskAccess,
  isPermissionError,
  protectedFolderFor,
} from '../../helpers/folderAccess';

const prefix = '@@Home';
const listDirectoryRequestVersion = {
  [DEVICE_TYPE.local]: 0,
  [DEVICE_TYPE.mtp]: 0,
};
let mtpSessionVersion = 0;
// the phone folder on screen: "storage id:path"
let shownPhoneFolder = null;

function shouldDeferMtpOperation(getState, deviceType, operation) {
  if (deviceType !== DEVICE_TYPE.mtp) {
    return false;
  }

  const progress = getState()?.Home?.fileTransfer?.progress;

  if (!isTransferPhaseActive(progress?.phase)) {
    return false;
  }

  logTransferEvent({
    sessionId: progress?.sessionId,
    event: 'mtp_operation_deferred',
    details: {
      operation,
      phase: progress?.phase,
    },
  });

  return true;
}

const actionTypesList = [
  'SET_TRANSFER_CENTER',
  'SET_FOCUSSED_FILE_EXPLORER_DEVICE_TYPE',
  'SET_CURRENT_BROWSE_PATH',
  'SET_SORTING_DIR_LISTS',
  'SET_SELECTED_DIR_LISTS',
  'SET_MULTI_SELECT_MODE',
  'LIST_DIRECTORY',
  'ENTER_DIRECTORY',
  'SET_MTP_ERRORS',
  'SET_MTP_STATUS',
  'CHANGE_MTP_STORAGE',
  'SET_FILE_TRANSFER_CLIPBOARD',
  'SET_FILE_TRANSFER_PROGRESS',
  'CLEAR_FILE_TRANSFER_PROGRESS',
  'CLEAR_FILE_TRANSFER',
  'SET_FILES_DRAG',
  'CLEAR_FILES_DRAG',
  'RESET_MTP_SESSION',
  'SET_FOLDER_ACCESS_REQUEST',
];

export const actionTypes = prefixer(prefix, actionTypesList);

// A protected folder OpenMTP must explain before macOS asks for it:
// { folderId, filePath, ignoreHidden, status } or null.
export function setFolderAccessRequest(request) {
  return {
    type: actionTypes.SET_FOLDER_ACCESS_REQUEST,
    payload: request,
  };
}

// Stores OpenMTP's choice for a protected folder. Dispatched as the Settings
// action directly: importing the Settings actions here would be circular.
export function saveFolderAccess(folderId, status) {
  return (dispatch, getState) => {
    const value = {
      ...(getState().Settings?.folderAccess || {}),
      [folderId]: status,
    };

    dispatch({
      type: '@@Settings/COMMON_SETTINGS',
      deviceType: null,
      payload: { key: 'folderAccess', value },
    });
    settingsStorage.setItems({ folderAccess: value });
  };
}

export function setFocussedFileExplorerDeviceType(data) {
  return {
    type: actionTypes.SET_FOCUSSED_FILE_EXPLORER_DEVICE_TYPE,
    payload: {
      ...data,
    },
  };
}

export function setSortingDirLists(data, deviceType) {
  return {
    type: actionTypes.SET_SORTING_DIR_LISTS,
    deviceType,
    payload: {
      ...data,
    },
  };
}

export function actionSetSelectedDirLists(data, deviceType) {
  return {
    type: actionTypes.SET_SELECTED_DIR_LISTS,
    deviceType,
    payload: {
      ...data,
    },
  };
}

export function setMultiSelectMode(enabled, deviceType) {
  return {
    type: actionTypes.SET_MULTI_SELECT_MODE,
    deviceType,
    payload: enabled,
  };
}

export function setCurrentBrowsePath(path, deviceType) {
  return {
    type: actionTypes.SET_CURRENT_BROWSE_PATH,
    deviceType,
    payload: path,
  };
}

export function resetMtpSession({ errorMessage = null } = {}) {
  mtpSessionVersion += 1;
  listDirectoryRequestVersion[DEVICE_TYPE.mtp] += 1;
  shownPhoneFolder = null;

  return {
    type: actionTypes.RESET_MTP_SESSION,
    payload: {
      errorMessage,
      disconnectedAt: Date.now(),
    },
  };
}

function actionListDirectory(data, deviceType, loading = null) {
  return {
    type: actionTypes.LIST_DIRECTORY,
    deviceType,
    payload: {
      nodes: data ?? [],
      isLoaded: true,
      loading,
    },
  };
}

function actionEnterDirectory(
  { path, nodes = [], selected = [], loading = null },
  deviceType
) {
  return {
    type: actionTypes.ENTER_DIRECTORY,
    deviceType,
    payload: { path, nodes, selected, loading },
  };
}

export function getSelectedStorageIdFromState(state) {
  const selectedStorage = getSelectedStorage(state.mtpStoragesList);

  if (isEmpty(selectedStorage?.id)) {
    return null;
  }

  return parseInt(selectedStorage.id, 10);
}

export function getSelectedStorage(mtpStoragesList) {
  checkIf(mtpStoragesList, 'object');

  if (isEmpty(mtpStoragesList)) {
    return null;
  }

  const mtpStoragesListKeys = Object.keys(mtpStoragesList);

  for (let i = 0; i < mtpStoragesListKeys.length; i += 1) {
    const itemKey = mtpStoragesListKeys[i];

    if (mtpStoragesList[itemKey].selected) {
      return { id: itemKey, data: mtpStoragesList[itemKey] };
    }
  }

  return null;
}

export function initializeMtp(
  {
    filePath,
    ignoreHidden,
    changeLegacyMtpStorageOnlyOnDeviceChange,
    deviceType,
  },
  getState
) {
  checkIf(deviceType, 'string');
  checkIf(filePath, 'string');
  checkIf(ignoreHidden, 'boolean');
  checkIf(changeLegacyMtpStorageOnlyOnDeviceChange, 'boolean');
  checkIf(getState, 'function');

  const { mtpStoragesList } = getState().Home;
  const { mtpMode } = getState().Settings;

  return async (dispatch) => {
    if (shouldDeferMtpOperation(getState, deviceType, 'initialize')) {
      return null;
    }

    try {
      const sessionVersion = mtpSessionVersion;

      switch (mtpMode) {
        case MTP_MODE.kalam:
          return dispatch(
            initKalamMtp(
              {
                filePath,
                ignoreHidden,
                deviceType,
              },
              getState,
              sessionVersion
            )
          );

        case MTP_MODE.legacy:
          return dispatch(
            initLegacyMtp(
              {
                filePath,
                ignoreHidden,
                deviceType,
                mtpStoragesList,
                changeLegacyMtpStorageOnlyOnDeviceChange,
              },
              getState,
              sessionVersion
            )
          );

        default:
          break;
      }
    } catch (e) {
      log.error(e);
    }
  };
}

export function disposeMtp({ deviceType, onSuccess, onError }, getState) {
  return async (dispatch) => {
    const { mtpMode } = getState().Settings;

    checkIf(deviceType, 'string');
    checkIf(onSuccess, 'function');
    checkIf(onError, 'function');
    checkIf(mtpMode, 'string');

    if (shouldDeferMtpOperation(getState, deviceType, 'dispose')) {
      const result = {
        error: MTP_ERROR.ErrorMtpLockExists,
        stderr: MTP_ERROR.ErrorMtpLockExists,
        data: null,
      };

      onError(result);

      return result;
    }

    try {
      switch (mtpMode) {
        case MTP_MODE.kalam:
          // eslint-disable-next-line no-case-declarations
          const { error, stderr, data } = await fileExplorerController.dispose({
            deviceType,
          });

          await new Promise((resolve) => {
            dispatch(
              churnMtpBuffer({
                deviceType,
                error,
                stderr,
                data,
                mtpMode,
                onSuccess: ({ _, __, data }) => {
                  dispatch(
                    actionSetMtpStatus({ info: {}, isAvailable: false })
                  );
                  dispatch(actionListDirectory([], deviceType));
                  dispatch(
                    actionSetSelectedDirLists({ selected: [] }, deviceType)
                  );
                  dispatch(actionChangeMtpStorage({}));

                  const _return = {
                    error: null,
                    stderr: null,
                    data,
                  };

                  onSuccess(_return);

                  return resolve(_return);
                },
                onError: ({ _, __, ___ }) => {
                  const _return = {
                    error,
                    stderr,
                    data: null,
                  };

                  onError(_return);

                  return resolve(_return);
                },
              })
            );
          });

          break;

        default:
          break;
      }
    } catch (e) {
      log.error(e);
    }
  };
}

// Only one Kalam initialisation may run at a time. A second concurrent call
// (e.g. app start + USB hotplug) hits the native lock, gets ErrorMtpLockExists
// and leaves the phone pane half-connected, so it waits for the running one.
let kalamInitInFlight = null;
let kalamInitFinishedAt = 0;

// A failed Kalam initialisation resets the USB device, which macOS reports as
// the phone being unplugged and plugged back in. Hotplug handlers use this to
// ignore those self-inflicted "attach" events instead of starting a new
// attempt, which used to loop forever while the phone was locked.
export const HOTPLUG_IGNORE_AFTER_INIT_MS = 8000;

const MTP_INIT_SLOW_ATTEMPT_MS = 4000;

export const isMtpInitRecentlyActive = (now = Date.now()) =>
  Boolean(kalamInitInFlight) ||
  now - kalamInitFinishedAt < HOTPLUG_IGNORE_AFTER_INIT_MS;

function initKalamMtp(args, getState, sessionVersion) {
  return (dispatch) => {
    if (kalamInitInFlight) {
      if (kalamInitInFlight.sessionVersion === sessionVersion) {
        return kalamInitInFlight.promise;
      }

      // the running attempt belongs to a previous session: its result will be
      // discarded, so start a fresh one as soon as it releases the device
      return kalamInitInFlight.promise.then(() =>
        dispatch(initKalamMtp(args, getState, sessionVersion))
      );
    }

    const promise = Promise.resolve(
      dispatch(runKalamMtpInit(args, getState, sessionVersion))
    ).finally(() => {
      if (kalamInitInFlight?.promise === promise) {
        kalamInitInFlight = null;
        kalamInitFinishedAt = Date.now();
      }
    });

    kalamInitInFlight = { sessionVersion, promise };

    return promise;
  };
}

function runKalamMtpInit(
  { filePath, ignoreHidden, deviceType },
  getState,
  sessionVersion
) {
  return async (dispatch) => {
    checkIf(filePath, 'string');
    checkIf(ignoreHidden, 'boolean');
    checkIf(deviceType, 'string');

    try {
      const { mtpMode } = getState().Settings;
      const { mtpDevice: preInitMtpDevice } = getState().Home;

      checkIf(preInitMtpDevice, 'object');

      dispatch(
        actionSetMtpStatus({
          isLoading: true,
        })
      );

      // Try up to 3 times with 400ms backoff if the USB device is transiently locked by PTPCamera or Preview
      let initResult = null;
      const MAX_ATTEMPTS = 3;

      for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt += 1) {
        // macOS' ptpcamerad grabs Android phones for Photos/Image Capture as
        // soon as they are plugged in. Stop it right before claiming the phone:
        // launchd restarts it within ~1s, but by then OpenMTP owns the device.
        try {
          // eslint-disable-next-line no-await-in-loop
          const { released } = await releasePhoneFromSystemDaemons();

          if (released.length > 0) {
            log.info(
              `Released the phone from: ${released
                .map(({ name, pid }) => `${name} (${pid})`)
                .join(', ')}`,
              'initKalamMtp'
            );
          }
        } catch (e) {
          log.error(e, 'initKalamMtp -> releasePhoneFromSystemDaemons');
        }

        const attemptStartedAt = Date.now();
        // ptpcamerad comes back within ~1s: keep it away until the native
        // layer has claimed the phone and opened the session
        const stopKeepingReleased = keepPhoneReleasedFromSystemDaemons();

        try {
          // eslint-disable-next-line no-await-in-loop
          initResult = await fileExplorerController.initialize({
            deviceType,
          });
        } finally {
          stopKeepingReleased();
        }

        // only quick failures are transient (e.g. the interface still being
        // released); a phone that doesn't answer times out after ~20s and
        // retrying just makes the user wait a minute for the same error
        const attemptWasSlow =
          Date.now() - attemptStartedAt > MTP_INIT_SLOW_ATTEMPT_MS;

        if (sessionVersion !== mtpSessionVersion) {
          return;
        }

        if (
          initResult.data ||
          attempt === MAX_ATTEMPTS ||
          attemptWasSlow ||
          (!isNoMtpError({
            error: initResult.error,
            stderr: initResult.stderr,
            mtpMode,
          }) &&
            initResult.stderr !== MTP_ERROR.ErrorDeviceSetup &&
            initResult.stderr !== MTP_ERROR.ErrorMtpLockExists)
        ) {
          break;
        }

        // eslint-disable-next-line no-await-in-loop
        await new Promise((resolve) => window.setTimeout(resolve, 400));
      }

      const { error, stderr, data } = initResult;

      if (sessionVersion !== mtpSessionVersion) {
        return;
      }

      // the device is busy with another operation: this attempt tells us
      // nothing about the connection, so don't mark the phone as available
      if (stderr === MTP_ERROR.ErrorMtpLockExists) {
        dispatch(actionSetMtpStatus({ isLoading: false }));

        return;
      }

      await new Promise((resolve) => {
        dispatch(
          churnMtpBuffer({
            deviceType,
            error,
            stderr,
            data,
            mtpMode,
            onSuccess: ({ _, __, data }) => {
              dispatch(actionSetMtpStatus({ info: data }));

              analyticsService.sendDeviceInfo();

              return resolve({
                error: null,
                stderr: null,
                data,
              });
            },
            onError: ({ _, __, ___ }) => {
              return resolve({
                error,
                stderr,
                data: null,
              });
            },
          })
        );
      });

      const { mtpDevice: postInitMtpDevice } = getState().Home;

      checkIf(postInitMtpDevice, 'object');

      if (!postInitMtpDevice.isAvailable) {
        return;
      }

      let _filePath = filePath;

      if (
        !undefinedOrNull(preInitMtpDevice?.info?.mtpDeviceInfo?.SerialNumber) &&
        !undefinedOrNull(
          postInitMtpDevice?.info?.mtpDeviceInfo?.SerialNumber
        ) &&
        preInitMtpDevice?.info?.mtpDeviceInfo?.SerialNumber !==
          postInitMtpDevice?.info?.mtpDeviceInfo?.SerialNumber
      ) {
        _filePath = DEVICES_DEFAULT_PATH[deviceType];
        dispatch(actionChangeMtpStorage({}));
      }

      dispatch(
        actionSetMtpStatus({
          isLoading: true,
        })
      );

      await new Promise((resolve) => {
        dispatch(
          listKalamStorages(
            {
              filePath,
              ignoreHidden,
              deviceType,
              onSuccess: () => {
                resolve();
              },
              onError: () => {
                resolve();
              },
            },
            getState,
            sessionVersion
          )
        );
      });

      if (sessionVersion !== mtpSessionVersion) {
        return;
      }

      const { mtpDevice: postStorageAccessMtpDevice } = getState().Home;

      checkIf(postStorageAccessMtpDevice, 'object');

      if (!postStorageAccessMtpDevice.isAvailable) {
        return;
      }

      dispatch(
        actionSetMtpStatus({
          isLoading: true,
        })
      );

      dispatch(
        reloadDirList(
          { filePath: _filePath, ignoreHidden, deviceType },
          getState
        )
      );
    } catch (e) {
      log.error(e);
    }
  };
}

function listKalamStorages(
  { filePath, ignoreHidden, deviceType, onSuccess, onError },
  getState,
  sessionVersion
) {
  return async (dispatch) => {
    checkIf(filePath, 'string');
    checkIf(ignoreHidden, 'boolean');
    checkIf(deviceType, 'string');
    checkIf(onSuccess, 'function');
    checkIf(onError, 'function');

    try {
      const { mtpMode } = getState().Settings;

      checkIf(mtpMode, 'string');

      const { error, stderr, data } = await fileExplorerController.listStorages(
        {
          deviceType,
        }
      );

      if (sessionVersion !== mtpSessionVersion) {
        return null;
      }

      return new Promise((resolve) => {
        dispatch(
          churnMtpBuffer({
            deviceType,
            error,
            stderr,
            data,
            mtpMode,
            onSuccess: async () => {
              dispatch(actionChangeMtpStorage({ ...data }));

              onSuccess();

              return resolve({
                error: null,
                stderr: null,
                data,
              });
            },
            onError: async () => {
              onError();

              return resolve({
                error,
                stderr,
                data: null,
              });
            },
          })
        );
      });
    } catch (e) {
      log.error(e);
    }
  };
}

function initLegacyMtp(
  {
    filePath,
    ignoreHidden,
    deviceType,
    mtpStoragesList,
    changeLegacyMtpStorageOnlyOnDeviceChange,
  },
  getState,
  sessionVersion
) {
  return async (dispatch) => {
    checkIf(filePath, 'string');
    checkIf(ignoreHidden, 'boolean');
    checkIf(deviceType, 'string');
    checkIf(mtpStoragesList, 'object');
    checkIf(changeLegacyMtpStorageOnlyOnDeviceChange, 'boolean');

    const { mtpMode } = getState().Settings;

    try {
      let initResult = null;
      const MAX_ATTEMPTS = 3;

      for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt += 1) {
        // eslint-disable-next-line no-await-in-loop
        initResult = await fileExplorerController.listStorages({
          deviceType,
        });

        if (sessionVersion !== mtpSessionVersion) {
          return;
        }

        if (
          initResult.data ||
          attempt === MAX_ATTEMPTS ||
          !isNoMtpError({
            error: initResult.error,
            stderr: initResult.stderr,
            mtpMode,
          })
        ) {
          break;
        }

        // eslint-disable-next-line no-await-in-loop
        await new Promise((resolve) => window.setTimeout(resolve, 400));
      }

      const { error, stderr, data } = initResult;

      if (sessionVersion !== mtpSessionVersion) {
        return;
      }

      dispatch(
        churnMtpBuffer({
          deviceType,
          error,
          stderr,
          data,
          mtpMode,
          onSuccess: () => {
            let updateMtpStorage = true;

            if (
              changeLegacyMtpStorageOnlyOnDeviceChange &&
              !isEmpty(mtpStoragesList) &&
              isArraysEqual(Object.keys(data), Object.keys(mtpStoragesList))
            ) {
              updateMtpStorage = false;
            }

            if (updateMtpStorage) {
              dispatch(actionChangeMtpStorage({ ...data }));
            }

            dispatch(
              listDirectory(
                {
                  filePath,
                  ignoreHidden,
                },
                deviceType,
                getState
              )
            );
          },
        })
      );
    } catch (e) {
      log.error(e);
    }
  };
}

export function actionChangeMtpStorage({ ...data }) {
  return {
    type: actionTypes.CHANGE_MTP_STORAGE,
    payload: data,
  };
}

/**
 *
 * @param args {isAvailable, error, isLoading, info}
 * @return {{payload: {}, type: *}}
 */
export function actionSetMtpStatus({ ...args }) {
  return {
    type: actionTypes.SET_MTP_STATUS,
    payload: args,
  };
}

// This is the main entry point of data received from the MTP kernel.
// The data received here undergoes processing and the neccessary actions are taken accordingly
export function churnMtpBuffer({
  deviceType,
  error,
  stderr,
  data,
  mtpMode,
  onSuccess,
  onError,
}) {
  checkIf(onSuccess, 'function');
  checkIf(mtpMode, 'string');

  return async (dispatch) => {
    try {
      const {
        mtpStatus,
        error: mtpError,
        throwAlert: mtpThrowAlert,
        logError: mtpLogError,
        reportError: mtpReportError,
      } = await processMtpBuffer({ error, stderr, mtpMode });

      dispatch(
        actionSetMtpStatus({
          isAvailable: mtpStatus,
          error: mtpMode === MTP_MODE.kalam ? stderr : error,
          isLoading: false,
        })
      );

      if (!mtpStatus) {
        dispatch(actionListDirectory([], deviceType));
        dispatch(actionSetSelectedDirLists({ selected: [] }, deviceType));

        if (onError) {
          onError({ error, stderr, data: null });
        }
      }

      if (mtpError) {
        log.error(
          mtpError,
          'churnMtpBuffer.mtpError',
          mtpLogError,
          true,
          mtpReportError === true,
          false
        );
        log.error(error, 'churnMtpBuffer.error', true, true, false);
        log.error(stderr, 'churnMtpBuffer.stderr', true, true, false);

        if (mtpThrowAlert) {
          dispatch(throwAlert({ message: mtpError.toString() }));
        }

        return;
      }

      return onSuccess({ error: null, stderr: null, data });
    } catch (e) {
      log.error(e);
    }
  };
}

// this is the main entry point of data received from the local disk file actions.
// the data received here undergoes processing and the neccessary actions are taken accordingly
export function churnLocalBuffer({
  _,
  error,
  stderr,
  data,
  onSuccess,
  onError,
}) {
  return (dispatch) => {
    try {
      const {
        error: localError,
        throwAlert: localThrowAlert,
        logError: localLogError,
      } = processLocalBuffer({ error, stderr });

      if (localError) {
        log.error(localError, 'churnLocalBuffer', localLogError);

        if (localThrowAlert) {
          dispatch(throwAlert({ message: localError.toString() }));
        }

        if (onError) {
          onError({ error, stderr, data: null });
        }

        return false;
      }

      checkIf(onSuccess, 'function');

      onSuccess({ error: null, stderr: null, data });
    } catch (e) {
      log.error(e);
    }
  };
}

export function listDirectory(
  {
    filePath,
    ignoreHidden,
    onError,
    onSuccess,
    skipAccessCheck = false,
    verify = false,
  },
  deviceType,
  getState
) {
  checkIf(filePath, 'string');
  checkIf(ignoreHidden, 'boolean');
  checkIf(getState, 'function');

  // before anything else: a request that isn't made must not end the reading
  // of the folder on screen
  if (shouldDeferMtpOperation(getState, deviceType, 'listDirectory')) {
    return (dispatch) => {
      if (filePath !== getState().Home.currentBrowsePath[deviceType]) {
        dispatch(
          throwAlert({
            message:
              'The phone is busy with a copy: its folders open again when it ends.',
            variant: 'info',
            autoHideDuration: 6000,
          })
        );
      }

      return null;
    };
  }

  const { mtpMode } = getState().Settings;
  const requestVersion = listDirectoryRequestVersion[deviceType] + 1;
  const isCancelled = () =>
    requestVersion !== listDirectoryRequestVersion[deviceType];

  listDirectoryRequestVersion[deviceType] = requestVersion;

  try {
    switch (deviceType) {
      case DEVICE_TYPE.local:
        return async (dispatch) => {
          // explain macOS-protected folders before macOS asks for them
          const protectedFolder = protectedFolderFor(filePath);
          const accessStatus = protectedFolder
            ? folderAccessStatus(
                getState().Settings?.folderAccess,
                protectedFolder.id
              )
            : null;

          if (
            protectedFolder &&
            accessStatus !== FOLDER_ACCESS.allowed &&
            !skipAccessCheck &&
            !hasFullDiskAccess()
          ) {
            dispatch(
              setFolderAccessRequest({
                folderId: protectedFolder.id,
                filePath,
                ignoreHidden,
                status: accessStatus,
              })
            );

            return;
          }

          const {
            error: localError,
            stderr: localStderr,
            data: localData,
          } = await fileExplorerController.listFiles({
            deviceType,
            filePath,
            ignoreHidden,
            storageId: null,
            isCancelled,
          });

          if (requestVersion !== listDirectoryRequestVersion[deviceType]) {
            return;
          }

          if (localError && protectedFolder && isPermissionError(localError)) {
            dispatch(
              saveFolderAccess(protectedFolder.id, FOLDER_ACCESS.denied)
            );
            dispatch(
              setFolderAccessRequest({
                folderId: protectedFolder.id,
                filePath,
                ignoreHidden,
                status: FOLDER_ACCESS.denied,
              })
            );

            return;
          }

          if (localError) {
            log.error(localError, 'listDirectory -> listFiles');

            dispatch(
              churnLocalBuffer({
                deviceType,
                error: localError,
                stderr: localStderr,
                data: localData,
                onSuccess: () => {},
              })
            );

            return;
          }

          if (protectedFolder && accessStatus !== FOLDER_ACCESS.allowed) {
            dispatch(
              saveFolderAccess(protectedFolder.id, FOLDER_ACCESS.allowed)
            );
          }

          dispatch(actionListDirectory(localData, deviceType));
          dispatch(setCurrentBrowsePath(filePath, deviceType));
          dispatch(actionSetSelectedDirLists({ selected: [] }, deviceType));

          if (onSuccess) {
            onSuccess({ error: null, stderr: localStderr, data: localData });
          }
        };

      case DEVICE_TYPE.mtp:
        return async (dispatch) => {
          const storageId = getSelectedStorageIdFromState(getState().Home);

          if (undefinedOrNull(storageId)) {
            return;
          }

          const { currentBrowsePath, directoryLists } = getState().Home;
          const previousFolder = shownPhoneFolder;
          const previousPath = currentBrowsePath[deviceType];
          const previousList = directoryLists[deviceType];
          const folderKey = `${storageId}:${filePath}`;
          const isOnScreen = folderKey === shownPhoneFolder;
          // a folder already on screen stays as it is until the new listing
          // is ready; another one opens right away and fills up
          const isQuiet = isOnScreen && !previousList.loading;

          if (!isOnScreen) {
            shownPhoneFolder = folderKey;
            dispatch(
              actionEnterDirectory(
                { path: filePath, loading: { read: 0, total: 0 } },
                deviceType
              )
            );
          }

          const result = await readPhoneFolder({
            list: (onUpdate) =>
              fileExplorerController.listPhoneFolder({
                filePath,
                ignoreHidden,
                storageId,
                verify,
                onUpdate,
              }),
            isCurrent: () => !isCancelled(),
            isPhoneBusy: () =>
              isTransferPhaseActive(
                getState().Home.fileTransfer.progress?.phase
              ),
            onUpdate: ({ nodes, reset, read, total }) => {
              if (isQuiet) {
                return;
              }

              dispatch(
                actionListDirectory(
                  nodes,
                  deviceType,
                  folderLoading({ read, total })
                )
              );

              const { selected } =
                getState().Home.directoryLists[deviceType].queue;

              // something may be gone from the phone meanwhile
              if (reset && selected.length > 0) {
                const paths = new Set(nodes.map(({ path }) => path));

                dispatch(
                  actionSetSelectedDirLists(
                    { selected: selected.filter((path) => paths.has(path)) },
                    deviceType
                  )
                );
              }
            },
          });

          // another folder was opened meanwhile
          if (!result) {
            return;
          }

          const { error, stderr, data } = result;

          await dispatch(
            churnMtpBuffer({
              deviceType,
              error,
              stderr,
              data,
              mtpMode,
              onSuccess: ({ error, stderr, data }) => {
                if (isQuiet) {
                  dispatch(actionListDirectory(data, deviceType));
                  dispatch(
                    actionSetSelectedDirLists({ selected: [] }, deviceType)
                  );
                }

                if (onSuccess) {
                  onSuccess({ error, stderr, data });
                }
              },

              onError: ({ error, stderr, data }) => {
                if (onError) {
                  onError({ error, stderr, data });
                }
              },
            })
          );

          if ((!error && !stderr) || isCancelled()) {
            return;
          }

          if (!getState().Home.mtpDevice.isAvailable) {
            shownPhoneFolder = null;

            return;
          }

          // it can't be read: back to the folder it was opened from
          if (!isOnScreen && previousFolder) {
            shownPhoneFolder = previousFolder;
            dispatch(
              actionEnterDirectory(
                {
                  path: previousPath,
                  nodes: previousList.nodes,
                  selected: previousList.queue.selected,
                },
                deviceType
              )
            );

            if (previousList.loading) {
              dispatch(
                listDirectory(
                  { filePath: previousPath, ignoreHidden },
                  deviceType,
                  getState
                )
              );
            }

            return;
          }

          // nothing to go back to: at least it isn't loading any more
          dispatch(
            actionListDirectory(
              getState().Home.directoryLists[deviceType].nodes,
              deviceType
            )
          );
        };

      default:
        break;
    }
  } catch (e) {
    log.error(e);
  }
}

export function reloadDirList(
  { filePath, ignoreHidden, deviceType },
  getState
) {
  checkIf(deviceType, 'inObjectValues', DEVICE_TYPE);
  checkIf(filePath, 'string');
  checkIf(ignoreHidden, 'boolean');
  checkIf(getState, 'function');

  // mtpMode lives in Settings: read from Home it was always undefined, so
  // Legacy mode never refreshed its storages on reload
  const { mtpDevice } = getState().Home;
  const { mtpMode } = getState().Settings;

  checkIf(mtpDevice, 'object');

  return (dispatch) => {
    switch (deviceType) {
      case DEVICE_TYPE.local:
        return dispatch(
          listDirectory({ filePath, ignoreHidden }, deviceType, getState)
        );

      case DEVICE_TYPE.mtp:
        if (shouldDeferMtpOperation(getState, deviceType, 'reloadDirectory')) {
          return null;
        }

        switch (mtpMode) {
          case MTP_MODE.legacy:
            return dispatch(
              initializeMtp(
                {
                  filePath,
                  ignoreHidden,
                  changeLegacyMtpStorageOnlyOnDeviceChange: true,
                  deviceType,
                },
                getState
              )
            );

          case MTP_MODE.kalam:
          default:
            dispatch(
              actionSetMtpStatus({
                isLoading: true,
              })
            );

            // if mtpdevice is available then list directory
            if (mtpDevice.isAvailable) {
              return dispatch(
                listDirectory(
                  {
                    filePath,
                    ignoreHidden,
                    // asked by the user: look at every file again
                    verify: true,
                    onError: ({ stderr }) => {
                      // if device was changed then reinitialize the mtp
                      if (stderr === MTP_ERROR.ErrorDeviceChanged) {
                        dispatch(
                          initializeMtp(
                            {
                              filePath,
                              ignoreHidden,
                              changeLegacyMtpStorageOnlyOnDeviceChange: true,
                              deviceType,
                            },
                            getState
                          )
                        );
                      }
                    },
                    onSuccess: () => {},
                  },
                  deviceType,
                  getState
                )
              );
            }

            // if the mtp was not previously initialized then initialize it
            return dispatch(
              initializeMtp(
                {
                  filePath,
                  ignoreHidden,
                  changeLegacyMtpStorageOnlyOnDeviceChange: true,
                  deviceType,
                },
                getState
              )
            );
        }

      default:
        break;
    }
  };
}

export function setFileTransferClipboard({ ...data }) {
  return {
    type: actionTypes.SET_FILE_TRANSFER_CLIPBOARD,
    payload: {
      ...data,
    },
  };
}

// the Transfers panel (running copy, items ready to paste, history)
export function setTransferCenter({ open }) {
  return {
    type: actionTypes.SET_TRANSFER_CENTER,
    payload: { open: Boolean(open) },
  };
}

export function setFileTransferProgress({ ...data }) {
  return {
    type: actionTypes.SET_FILE_TRANSFER_PROGRESS,
    payload: {
      ...data,
    },
  };
}

export function clearFileTransfer() {
  return {
    type: actionTypes.CLEAR_FILE_TRANSFER,
  };
}

export function clearFileTransferProgress() {
  return {
    type: actionTypes.CLEAR_FILE_TRANSFER_PROGRESS,
  };
}

export function setFilesDrag({ ...data }) {
  return {
    type: actionTypes.SET_FILES_DRAG,
    payload: {
      ...data,
    },
  };
}

export function clearFilesDrag() {
  return {
    type: actionTypes.CLEAR_FILES_DRAG,
  };
}
