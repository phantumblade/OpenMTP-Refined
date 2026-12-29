import { MTP_ERROR } from '../enums/mtpError';

// Reading a folder of the phone while it is shown (see listing.go): the
// files arrive in groups, and the reading steps aside for anything else the
// phone is asked to do.

const RETRY_MS = 400;

const wait = (ms) =>
  new Promise((resolve) => {
    setTimeout(resolve, ms);
  });

// the files to show after an update of the folder
export const applyFolderUpdate = (nodes, { reset, files }) =>
  reset ? files : nodes.concat(files);

// how far the reading is, or null when every file of the folder is known
export const folderLoading = ({ read, total }) =>
  read < total ? { read, total } : null;

// a folder just opened, before its first files
export const isFolderWaiting = (directoryList) =>
  Boolean(directoryList?.loading) && directoryList.nodes.length === 0;

/**
 * Reads a folder to the end. When the phone was needed for something else
 * meanwhile, it waits and goes on: what was read is kept by the phone side.
 *
 * @param list {function(onUpdate): Promise<{error, stderr, data}>}
 * @param isCurrent {function(): boolean} false once another folder is opened
 * @param isPhoneBusy {function(): boolean} a copy is running
 * @param onUpdate {function({nodes, read, total, reset})}
 * @return {Promise<object|null>} the result with every file in data; null when
 * another folder was opened
 */
export const readPhoneFolder = async ({
  list,
  isCurrent,
  isPhoneBusy,
  onUpdate,
  sleep = wait,
}) => {
  let nodes = [];
  let interrupted = false;

  for (;;) {
    // eslint-disable-next-line no-await-in-loop, no-loop-func
    const result = await list((update) => {
      if (!isCurrent()) {
        return;
      }

      nodes = applyFolderUpdate(nodes, update);
      onUpdate({ ...update, nodes });
    });

    if (!isCurrent()) {
      return null;
    }

    const steppedAside = result?.stderr === MTP_ERROR.ErrorListingStopped;
    const stillBusy =
      interrupted && result?.stderr === MTP_ERROR.ErrorMtpLockExists;

    if (!steppedAside && !stillBusy) {
      const failed = !result || result.error || result.stderr;

      return { ...result, data: failed ? null : nodes };
    }

    interrupted = true;

    do {
      // eslint-disable-next-line no-await-in-loop
      await sleep(RETRY_MS);

      if (!isCurrent()) {
        return null;
      }
    } while (isPhoneBusy());
  }
};
