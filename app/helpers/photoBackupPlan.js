import path from 'path';

// Where the phone keeps the camera's photos and videos.
export const PHOTO_BACKUP_SOURCE = '/DCIM';

// Only inspect names that the phone will actually copy. lstat uses the
// destination volume's case rules and never follows a final symlink.
export async function inspectBackupFiles(dir, files, lstat, isCancelled) {
  const existing = new Map();

  for (const { name } of files) {
    if (
      !name ||
      name === '.' ||
      name === '..' ||
      path.basename(name) !== name
    ) {
      throw new Error('Invalid backup file name');
    }
  }

  try {
    const folder = await lstat(dir);

    if (!folder.isDirectory()) {
      throw new Error('Invalid backup directory');
    }
  } catch (error) {
    if (error.code === 'ENOENT') {
      return existing;
    }

    throw error;
  }

  for (let i = 0; i < files.length; i += 32) {
    if (isCancelled()) {
      break;
    }

    // eslint-disable-next-line no-await-in-loop
    await Promise.all(
      files.slice(i, i + 32).map(async ({ name }) => {
        try {
          const info = await lstat(path.join(dir, name));

          existing.set(name, info.isFile() ? info.size : null);
        } catch (error) {
          if (error.code !== 'ENOENT') {
            throw error;
          }
        }
      })
    );
  }

  return existing;
}

export function backupDirectory(destinationRoot, sourceRoot, dir) {
  const relative = path.posix.relative(sourceRoot, dir);

  if (relative === '..' || relative.startsWith('../')) {
    throw new Error('Invalid backup directory');
  }

  return path.join(destinationRoot, relative);
}

// What a backup still has to copy. [phoneFolders] is the phone's camera
// tree, one entry per folder: { dir, files: [{ name, path, size }] }.
// [localFiles(dir)] returns a Map of file name -> size for a Mac folder.
// Only files whose name the matching Mac folder doesn't have are copied, so
// nothing is copied twice and nothing on the Mac is ever overwritten: a
// same-named file of another size (an edited photo, an interrupted copy) is
// left alone and counted in [conflicts].
export const planPhotoBackup = ({
  phoneFolders,
  destinationRoot,
  localFiles,
  sourceRoot = PHOTO_BACKUP_SOURCE,
}) =>
  phoneFolders
    .map(({ dir, files }) => {
      const localDir = backupDirectory(destinationRoot, sourceRoot, dir);
      const existing = localFiles(localDir);
      const missing = files.filter(({ name }) => !existing.has(name));

      return {
        phoneDir: dir,
        localDir,
        files: missing.map((file) => file.path),
        conflicts: files.filter(
          ({ name, size }) => existing.has(name) && existing.get(name) !== size
        ).length,
        bytes: missing.reduce((total, { size }) => total + (size || 0), 0),
      };
    })
    .filter(({ files, conflicts }) => files.length > 0 || conflicts > 0);

export const planTotals = (plan) =>
  plan.reduce(
    (totals, { files, bytes, conflicts }) => ({
      files: totals.files + files.length,
      bytes: totals.bytes + bytes,
      conflicts: totals.conflicts + conflicts,
    }),
    { files: 0, bytes: 0, conflicts: 0 }
  );
