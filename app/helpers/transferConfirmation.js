// The transfer that waits for "replace existing items?" and the dialog that
// asks it live in different places: the pane that started the paste keeps
// the pending session, while the transfer dialog is drawn once for the whole
// window. The pane leaves its answer handler here; the dialog's buttons call
// it.

let pending = null;

export const waitForTransferConfirmation = (sessionId, answer) => {
  pending = { sessionId, answer };
};

export const hasTransferConfirmation = (sessionId) =>
  Boolean(pending && (!sessionId || pending.sessionId === sessionId));

// [answer]: false to cancel the copy; true to replace and merge
// everything; { choices: { source: 'replace' | 'keepBoth' | 'skip' } } to
// say it item by item (see helpers/transferConflicts)
export const answerTransferConfirmation = (answer) => {
  const current = pending;

  pending = null;

  if (current) {
    current.answer(
      answer && typeof answer === 'object' ? answer : Boolean(answer)
    );
  }

  return Boolean(current);
};

export const clearTransferConfirmation = () => {
  pending = null;
};
