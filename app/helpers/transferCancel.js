import fileExplorerController from '../data/file-explorer/controllers/FileExplorerController';
import { DEVICE_TYPE } from '../enums';

// "Cancel" on a running copy. The copy stops before its next file (never in
// the middle of one, see kalam's cancel.go) and then ends with the error
// type ErrorTransferCancelled. The request is kept per copy: the native side
// forgets it when the next transfer call starts (a backup is several), so
// it is sent again from the copy's progress until the copy stops.

const requested = new Set();

export const TRANSFER_CANCELLED_ERROR = 'ErrorTransferCancelled';

const sendToNative = () => {
  try {
    fileExplorerController.cancelTransfer({ deviceType: DEVICE_TYPE.mtp });
  } catch (e) {
    // the copy then simply finishes
  }
};

export const requestTransferCancel = (sessionId) => {
  if (!sessionId) {
    return;
  }

  requested.add(sessionId);
  sendToNative();
};

// "Cancel" while the destination is being checked: the phone stops looking
// and is free again. Nothing is remembered for the copy: the same clipboard
// pasted again keeps its session id and must not start out cancelled.
export const stopDestinationCheck = sendToNative;

export const isTransferCancelRequested = (sessionId) =>
  Boolean(sessionId) && requested.has(sessionId);

// from the copy's progress: make sure the native side knows
export const resendTransferCancel = (sessionId) => {
  if (isTransferCancelRequested(sessionId)) {
    sendToNative();
  }
};

export const forgetTransferCancel = (sessionId) => {
  requested.delete(sessionId);
};

export const isTransferCancelledError = ({ error, stderr } = {}) =>
  stderr === TRANSFER_CANCELLED_ERROR ||
  error === TRANSFER_CANCELLED_ERROR ||
  /transfer cancelled/i.test(String(error || ''));
