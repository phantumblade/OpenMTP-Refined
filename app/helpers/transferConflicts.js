// Items of a copy that are already at the destination, and what to do with
// each one: replace it (a folder is merged), keep both (the new one takes
// a free name, "IMG_1 (1).jpg") or skip it (it stays as it is).

export const CONFLICT_CHOICE = {
  replace: 'replace',
  keepBoth: 'keepBoth',
  skip: 'skip',
};

const nameOf = (fullPath) => {
  const parts = String(fullPath || '')
    .split(/[\\/]/)
    .filter(Boolean);

  return parts[parts.length - 1] || '';
};

// [sources]: the paths being copied; [existingNames]: the names of those
// already at the destination; [sourceNodes] / [destinationNodes]: what the
// panes list, by path and by name, for sizes and kinds (either may miss)
export const buildConflicts = ({
  sources,
  existingNames,
  sourceNodes = new Map(),
  destinationNodes = new Map(),
}) => {
  const taken = new Set(existingNames);

  return sources
    .filter((source) => taken.has(nameOf(source)))
    .map((source) => {
      const name = nameOf(source);
      const from = sourceNodes.get(source) || null;
      const there = destinationNodes.get(name) || null;
      const isFolder = Boolean(from?.isFolder || there?.isFolder);
      const sourceSize = from && !from.isFolder ? from.size : null;
      const existingSize = there && !there.isFolder ? there.size : null;
      // a file of the same size is very likely the same file (a copy that
      // stopped halfway leaves a smaller one behind): leave it be
      const same =
        !isFolder &&
        Number.isFinite(sourceSize) &&
        Number.isFinite(existingSize) &&
        sourceSize > 0 &&
        sourceSize === existingSize;

      return {
        source,
        name,
        isFolder,
        sourceSize,
        existingSize,
        same,
        suggested: same ? CONFLICT_CHOICE.skip : CONFLICT_CHOICE.replace,
      };
    });
};

// "IMG_1.jpg", 2 -> "IMG_1 (2).jpg"; a folder or ".bashrc" keeps no
// extension: "Foto (2)", ".bashrc (2)"
export const keepBothName = (name, k, isFolder = false) => {
  const dot = name.lastIndexOf('.');

  if (isFolder || dot <= 0) {
    return `${name} (${k})`;
  }

  return `${name.slice(0, dot)} (${k})${name.slice(dot)}`;
};

export const KEEP_BOTH_TRIES = 30;

// every candidate name to check at the destination, for [items]
export const keepBothCandidates = (items) =>
  items.flatMap((item) =>
    Array.from({ length: KEEP_BOTH_TRIES }, (_, i) =>
      keepBothName(item.name, i + 1, item.isFolder)
    )
  );

// the first free name for each item: not at the destination ([taken]) and
// not given to another item of this copy; { source: newName }, or null if
// one of them found no free name
export const pickKeepBothNames = (items, taken) => {
  const used = new Set(taken);
  const renames = {};

  for (const item of items) {
    let picked = null;

    for (let k = 1; k <= KEEP_BOTH_TRIES && !picked; k += 1) {
      const candidate = keepBothName(item.name, k, item.isFolder);

      if (!used.has(candidate)) {
        picked = candidate;
      }
    }

    if (!picked) {
      return null;
    }

    used.add(picked);
    renames[item.source] = picked;
  }

  return renames;
};

// what the copy does with [choices] ({ source: choice }): the paths still
// to copy and those of them to keep both of
export const applyConflictChoices = (queue, conflicts, choices = {}) => {
  const choiceOf = (conflict) => choices[conflict.source] || conflict.suggested;
  const skipped = new Set(
    conflicts
      .filter((conflict) => choiceOf(conflict) === CONFLICT_CHOICE.skip)
      .map((conflict) => conflict.source)
  );

  return {
    queue: queue.filter((source) => !skipped.has(source)),
    keepBoth: conflicts.filter(
      (conflict) => choiceOf(conflict) === CONFLICT_CHOICE.keepBoth
    ),
    skipped: skipped.size,
  };
};
