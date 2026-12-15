import { createSelector } from 'reselect';

// Each pane owns an index of the filtered listing. Selection changes only
// visit selected paths; neither scrolling nor progress updates re-scan it.
export const createSelectionSummary = () => {
  const index = createSelector(
    (nodes) => nodes,
    (nodes) => new Map(nodes.map((node) => [node.path, node]))
  );
  const summarize = createSelector(
    (byPath) => byPath,
    (_, paths) => paths,
    (byPath, paths) => {
      let files = 0;
      let folders = 0;
      let known = 0;
      let bytes = 0;

      new Set(paths).forEach((path) => {
        const node = byPath.get(path);

        if (!node) {
          return;
        }

        if (node.isFolder) {
          folders += 1;

          return;
        }

        files += 1;
        if (Number.isSafeInteger(node.size) && node.size >= 0) {
          known += 1;
          bytes += node.size;
        }
      });

      const count = files + folders;

      return count ? { count, files, folders, known, bytes } : null;
    }
  );

  return (nodes, paths) =>
    paths.length ? summarize(index(nodes), paths) : null;
};

// Independent steps: a single large video and many small photos should
// highlight different counters. Sizes follow Finder's decimal units.
export const selectionTone = (value, [medium, large, huge]) => {
  if (value >= huge) return 'hot';
  if (value >= large) return 'warm';
  if (value >= medium) return 'active';

  return 'quiet';
};

// Pure click-selection transition matching macOS Finder behaviour:
// - plain click replaces the selection and sets anchor/cursor
// - Cmd+click (Ctrl+click on non-macOS) or multi-select mode toggles one item
// - Shift+click selects the contiguous range from anchor to target
// - Cmd+Shift+click adds that range to the existing selection
export const computeNextSelection = ({
  path,
  selected = [],
  orderedPaths = [],
  anchor = null,
  selectionIntent = 'row',
  multiSelectMode = false,
  shiftKey = false,
  metaKey = false,
  ctrlKey = false,
  isMac = true,
}) => {
  const isToggleModifier = isMac ? Boolean(metaKey) : Boolean(ctrlKey);
  const isToggle =
    Boolean(multiSelectMode) ||
    selectionIntent === 'toggle' ||
    isToggleModifier;
  const isRange = Boolean(shiftKey) && selectionIntent !== 'toggle';

  if (selectionIntent === 'replace') {
    return { selected: [path], anchor: path, cursor: path };
  }

  if (isRange) {
    const fallbackAnchor = selected.length
      ? selected[selected.length - 1]
      : null;
    const effectiveAnchor =
      anchor && orderedPaths.includes(anchor) ? anchor : fallbackAnchor;
    const anchorIndex = effectiveAnchor
      ? orderedPaths.indexOf(effectiveAnchor)
      : -1;
    const pathIndex = orderedPaths.indexOf(path);

    if (anchorIndex > -1 && pathIndex > -1) {
      const start = Math.min(anchorIndex, pathIndex);
      const end = Math.max(anchorIndex, pathIndex);
      const rangePaths = orderedPaths.slice(start, end + 1);

      if (isToggle && selected.length > 0) {
        const seen = new Set(selected);
        const merged = [...selected];

        rangePaths.forEach((itemPath) => {
          if (!seen.has(itemPath)) {
            seen.add(itemPath);
            merged.push(itemPath);
          }
        });

        return {
          selected: merged,
          anchor: effectiveAnchor,
          cursor: path,
        };
      }

      return {
        selected: rangePaths,
        anchor: effectiveAnchor,
        cursor: path,
      };
    }

    return { selected: [path], anchor: path, cursor: path };
  }

  if (!isToggle) {
    return { selected: [path], anchor: path, cursor: path };
  }

  if (!selected.includes(path)) {
    return {
      selected: [...selected, path],
      anchor: path,
      cursor: path,
    };
  }

  const nextSelected = selected.filter((itemPath) => itemPath !== path);
  const fallback = nextSelected.length
    ? nextSelected[nextSelected.length - 1]
    : null;
  const nextAnchor = anchor === path ? fallback : anchor;

  return {
    selected: nextSelected,
    anchor: nextAnchor,
    cursor: fallback,
  };
};
