import fs from 'fs';
import path from 'path';
import {
  FAKE_PHONE_MODELS,
  FAKE_TRANSFER_SPEEDS,
  getDevOptions,
} from './devMode';

// The developer mode's fake phone: answers like Kalam (same calls, same
// shapes, same error codes), so every screen of the app runs its real code
// on it. Its files live in memory; copying from it writes small real
// pictures on the Mac (a coloured gradient with the file name), copying to
// it adds the files to its memory. Problems (a phone that stops answering,
// a broken copy, a full memory) are set from the developer panel.

const MB = 1000 * 1000;
const GB = 1000 * MB;
const CARD_ID = 131073;
const INTERNAL_ID = 65537;

/* ---------- the files ---------- */

let nextObjectId = 100;

const newObjectId = () => {
  nextObjectId += 1;

  return nextObjectId;
};

const folder = (name, children = [], date = Date.now()) => ({
  name,
  isFolder: true,
  size: 0,
  date,
  objectId: newObjectId(),
  children: new Map(children.map((child) => [child.name, child])),
});

const file = (name, size, date) => ({
  name,
  isFolder: false,
  size,
  date,
  objectId: newObjectId(),
});

// a stable pseudo-random sequence, so the fake phone looks the same each time
const seeded = (seed) => {
  let value = seed;

  return () => {
    value = (value * 16807) % 2147483647;

    return (value - 1) / 2147483646;
  };
};

const pad = (n) => String(n).padStart(2, '0');

const stamp = (time) => {
  const d = new Date(time);

  return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}_${pad(
    d.getHours()
  )}${pad(d.getMinutes())}${pad(d.getSeconds())}`;
};

const buildInternal = () => {
  const random = seeded(7);
  const now = Date.now();
  const day = 24 * 3600 * 1000;
  const camera = [];

  for (let i = 0; i < 48; i += 1) {
    const time = now - Math.floor(i * 1.7 * day + random() * day);
    const video = i % 9 === 4;

    camera.push(
      video
        ? file(
            `VID_${stamp(time)}.mp4`,
            Math.round((40 + random() * 300) * MB),
            time
          )
        : file(
            `IMG_${stamp(time)}.jpg`,
            Math.round((2 + random() * 5) * MB),
            time
          )
    );
  }

  const screenshots = [];

  for (let i = 0; i < 9; i += 1) {
    const time = now - Math.floor(i * 3 * day + random() * day);

    screenshots.push(
      file(
        `Screenshot_${stamp(time)}.png`,
        Math.round((0.4 + random()) * MB),
        time
      )
    );
  }

  // large enough to see a folder fill up while it is read
  const archive = [];

  for (let i = 0; i < 4500; i += 1) {
    const time = now - 400 * day - i * 3 * 3600 * 1000;

    archive.push(
      file(`IMG_${stamp(time)}.jpg`, Math.round((2 + random() * 3) * MB), time)
    );
  }

  return folder('', [
    folder('DCIM', [
      folder('Camera', camera),
      folder('Archivio 2025', archive),
      folder('.thumbnails', [file('.database_uuid', 36, now - 90 * day)]),
    ]),
    folder('Pictures', [
      folder('Screenshots', screenshots),
      folder('WhatsApp Images', [
        file('IMG-20261102-WA0003.jpg', 214000, now - 24 * day),
        file('IMG-20261109-WA0011.jpg', 188000, now - 17 * day),
        file('IMG-20261118-WA0002.jpg', 302000, now - 8 * day),
      ]),
    ]),
    folder('Download', [
      file('Biglietto_treno.pdf', 412000, now - 3 * day),
      file('Contratto affitto 2026.pdf', 1870000, now - 40 * day),
      file('foto_vacanze.zip', 248 * MB, now - 61 * day),
      file('app-release.apk', 38 * MB, now - 12 * day),
    ]),
    folder('Documents', [
      file('Appunti.txt', 6400, now - 2 * day),
      file('Preventivo cucina.docx', 98000, now - 33 * day),
    ]),
    folder('Music', [
      folder('Playlist estate', [
        file('01 - Intro.mp3', 4.1 * MB, now - 120 * day),
        file('02 - Mare.mp3', 6.3 * MB, now - 120 * day),
        file('03 - Notte.flac', 31 * MB, now - 120 * day),
      ]),
    ]),
    folder('Movies', []),
    folder('Android', [folder('data', []), folder('media', [])]),
    folder('.trashed', []),
  ]);
};

const buildCard = () => {
  const now = Date.now();
  const day = 24 * 3600 * 1000;

  return folder('', [
    folder('DCIM', [
      folder('Camera', [
        file('IMG_20250714_183402.jpg', 4.4 * MB, now - 500 * day),
        file('IMG_20250714_183417.jpg', 4.1 * MB, now - 500 * day),
        file('VID_20250715_101233.mp4', 512 * MB, now - 499 * day),
      ]),
    ]),
    folder('Backup', [file('rubrica.vcf', 82000, now - 200 * day)]),
  ]);
};

let storages = null;

const roots = () => {
  if (!storages) {
    storages = {
      [INTERNAL_ID]: {
        name: 'Memoria condivisa interna',
        total: 128 * GB,
        tree: buildInternal(),
      },
      [CARD_ID]: { name: 'Scheda SD', total: 64 * GB, tree: buildCard() },
    };
  }

  return storages;
};

// back to the files it started with
export const resetFakePhone = () => {
  storages = null;
};

const splitPath = (fullPath) =>
  String(fullPath || '/')
    .split('/')
    .filter(Boolean);

const nodeAt = (storageId, fullPath) => {
  const storage = roots()[storageId];

  if (!storage) {
    return null;
  }

  let node = storage.tree;

  for (const part of splitPath(fullPath)) {
    node = node?.isFolder ? node.children.get(part) : null;

    if (!node) {
      return null;
    }
  }

  return node;
};

const sizeOf = (node) =>
  node.isFolder
    ? Array.from(node.children.values()).reduce((sum, n) => sum + sizeOf(n), 0)
    : node.size;

const used = (storageId) => sizeOf(roots()[storageId].tree);

const ok = (data) => ({ error: null, stderr: null, data });
const fail = (stderr, error = stderr) => ({ error, stderr, data: null });
const later = (value, ms = 120) =>
  new Promise((resolve) => setTimeout(() => resolve(value), ms));

const info = (node, parentPath, parentId) => {
  const fullPath = path.posix.join(parentPath, node.name);

  return {
    size: node.size,
    isFolder: node.isFolder,
    dateAdded: new Date(node.date).toISOString(),
    name: node.name,
    path: fullPath,
    parentPath,
    extension: node.isFolder
      ? ''
      : path.extname(node.name).replace('.', '').toLowerCase(),
    parentId,
    objectId: node.objectId,
  };
};

/* ---------- small real pictures for the copies to the Mac ---------- */

const HUES = [214, 28, 142, 266, 350, 186];

const pictureFor = (name, index) => {
  try {
    const canvas = document.createElement('canvas');

    canvas.width = 480;
    canvas.height = 360;

    const g = canvas.getContext('2d');
    const hue = HUES[index % HUES.length];
    const gradient = g.createLinearGradient(0, 0, 480, 360);

    gradient.addColorStop(0, `hsl(${hue}, 70%, 62%)`);
    gradient.addColorStop(1, `hsl(${(hue + 40) % 360}, 75%, 38%)`);
    g.fillStyle = gradient;
    g.fillRect(0, 0, 480, 360);
    g.fillStyle = 'rgba(255,255,255,0.9)';
    g.font = '600 22px -apple-system, sans-serif';
    g.fillText(name, 24, 330);
    g.font = '800 64px -apple-system, sans-serif';
    g.fillText('Test', 24, 90);

    const type = /\.png$/i.test(name) ? 'image/png' : 'image/jpeg';
    const data = canvas.toDataURL(type, 0.82).split(',')[1];

    return Buffer.from(data, 'base64');
  } catch (e) {
    return Buffer.from(`OpenMTP test file: ${name}\n`);
  }
};

const contentFor = (name, index) =>
  /\.(jpe?g|png)$/i.test(name)
    ? pictureFor(name, index)
    : Buffer.from(
        `OpenMTP Refined - file di prova della modalità sviluppatore: ${name}\n`
      );

/* ---------- the Kalam-like API ---------- */

let cancelRequested = false;

// like Kalam: only the newest listing goes on, a copy stops it, and what was
// read is kept (folder object id -> ids read)
let listing = 0;
const readObjects = new Map();

export class FakeKalam {
  // like Kalam: the copy stops before its next file
  cancelTransfer() {
    cancelRequested = true;

    return true;
  }

  async initialize() {
    const { fakePhoneConnection, fakePhoneModel } = getDevOptions();

    if (fakePhoneConnection && fakePhoneConnection !== 'ok') {
      return later(
        fail(fakePhoneConnection, `Simulated: ${fakePhoneConnection}`),
        500
      );
    }

    const model =
      FAKE_PHONE_MODELS.find(({ id }) => id === fakePhoneModel) ||
      FAKE_PHONE_MODELS[0];

    return later(
      ok({
        mtpDeviceInfo: {
          Manufacturer: model.manufacturer,
          Model: model.model,
          DeviceVersion: '1.0',
          SerialNumber: `OPENMTP-TEST-${model.id}`,
          MTPExtension: 'android.com: 1.0;',
        },
        usbDeviceInfo: {
          IdVendor: 0x18d1,
          IdProduct: 0x4ee1,
          Manufacturer: model.manufacturer,
          Product: model.model,
          SerialNumber: `OPENMTP-TEST-${model.id}`,
        },
      }),
      700
    );
  }

  async fetchDeviceInfo() {
    return this.initialize();
  }

  async dispose() {
    return ok(true);
  }

  async listStorages() {
    const { fakePhoneCard, fakePhoneConnection } = getDevOptions();

    if (fakePhoneConnection === 'ErrorNoStorage') {
      return later(fail('ErrorNoStorage'));
    }

    const ids = fakePhoneCard ? [INTERNAL_ID, CARD_ID] : [INTERNAL_ID];

    return later(
      ok(
        ids.map((id) => {
          const storage = roots()[id];

          return {
            Sid: id,
            Info: {
              StorageType: 3,
              FilesystemType: 2,
              AccessCapability: 0,
              MaxCapability: storage.total,
              FreeSpaceInBytes: Math.max(0, storage.total - used(id) - 41 * GB),
              FreeSpaceInImages: 0,
              StorageDescription: storage.name,
              VolumeLabel: '',
            },
          };
        })
      )
    );
  }

  async walk({ storageId, fullPath, skipHiddenFiles }) {
    const node = nodeAt(storageId, fullPath);

    if (!node || !node.isFolder) {
      return later(fail('ErrorFileNotFound', 'path not found'));
    }

    const parentPath = `/${splitPath(fullPath).join('/')}`;

    return later(
      ok(
        Array.from(node.children.values())
          .filter((child) => !skipHiddenFiles || !child.name.startsWith('.'))
          .map((child) => info(child, parentPath, node.objectId))
      ),
      90 + Math.min(400, node.children.size * 6)
    );
  }

  async listFolder({ storageId, fullPath, skipHiddenFiles, onUpdate }) {
    listing += 1;

    const ticket = listing;
    const node = nodeAt(storageId, fullPath);

    if (!node || !node.isFolder) {
      return later(fail('ErrorInvalidPath', 'path not found'));
    }

    const parentPath = `/${splitPath(fullPath).join('/')}`;
    const children = Array.from(node.children.values());
    const read = readObjects.get(node.objectId) ?? new Set();
    const known = children.filter(({ objectId }) => read.has(objectId));
    const missing = children.filter(({ objectId }) => !read.has(objectId));
    const total = children.length;
    const files = (nodes) =>
      nodes
        .filter((child) => !skipHiddenFiles || !child.name.startsWith('.'))
        .map((child) => info(child, parentPath, node.objectId));

    readObjects.set(node.objectId, read);
    await later(null, 60);

    if (ticket !== listing) {
      return fail('ErrorListingStopped', 'listing stopped');
    }

    onUpdate({ reset: true, files: files(known), read: known.length, total });

    for (let i = 0; i < missing.length; i += 150) {
      const group = missing.slice(i, i + 150);

      // eslint-disable-next-line no-await-in-loop
      await later(null, group.length * 2);

      if (ticket !== listing) {
        return fail('ErrorListingStopped', 'listing stopped');
      }

      group.forEach(({ objectId }) => read.add(objectId));
      onUpdate({
        reset: false,
        files: files(group),
        read: known.length + i + group.length,
        total,
      });
    }

    return ok(true);
  }

  async fileExist({ storageId, files }) {
    return later(
      ok(
        files.map((fullpath) => ({
          fullpath,
          exists: Boolean(nodeAt(storageId, fullpath)),
        }))
      )
    );
  }

  async makeDirectory({ storageId, fullPath }) {
    const parts = splitPath(fullPath);
    const parent = nodeAt(storageId, `/${parts.slice(0, -1).join('/')}`);

    if (!parent?.isFolder) {
      return later(fail('ErrorInvalidPath'));
    }

    parent.children.set(
      parts[parts.length - 1],
      folder(parts[parts.length - 1])
    );

    return later(ok(true));
  }

  async deleteFile({ storageId, files }) {
    files.forEach((fullPath) => {
      const parts = splitPath(fullPath);
      const parent = nodeAt(storageId, `/${parts.slice(0, -1).join('/')}`);

      parent?.children?.delete(parts[parts.length - 1]);
    });

    return later(ok(true), 300);
  }

  async renameFile({ storageId, fullPath, newFilename }) {
    const parts = splitPath(fullPath);
    const parent = nodeAt(storageId, `/${parts.slice(0, -1).join('/')}`);
    const node = parent?.children?.get(parts[parts.length - 1]);

    if (!node) {
      return later(fail('ErrorFileNotFound'));
    }

    parent.children.delete(node.name);
    node.name = newFilename;
    parent.children.set(newFilename, node);

    return later(ok(true));
  }

  /* copies, with the progress the real one reports */
  async transferFiles({
    direction,
    storageId,
    sources,
    destination,
    renames = null,
    preprocessFiles,
    onError,
    onPreprocess,
    onProgress,
    onCompleted,
  }) {
    const { fakeTransferProblem, fakeTransferSpeed } = getDevOptions();
    const cancelled = () => {
      if (!cancelRequested) {
        return null;
      }

      const result = fail('ErrorTransferCancelled', 'transfer cancelled');

      onError(result);

      return result;
    };

    cancelRequested = false;
    listing += 1;
    const speed = (FAKE_TRANSFER_SPEEDS[fakeTransferSpeed] || 38) * MB;
    const download = direction === 'download';
    const items = [];

    // what to copy: every file under the sources
    const collect = (entry, target) => {
      if (entry.isFolder) {
        items.push({ ...entry, target, folder: true });
        entry.children.forEach((child, name) =>
          collect(
            { ...child, children: child.children, name },
            path.join(target, name)
          )
        );
      } else {
        items.push({ ...entry, target });
      }
    };

    try {
      sources.forEach((source) => {
        if (download) {
          const node = nodeAt(storageId, source);

          if (!node) {
            throw Object.assign(new Error('not found'), {
              code: 'ErrorFileNotFound',
            });
          }

          collect(node, path.join(destination, renames?.[source] || node.name));
        } else {
          const walkLocal = (localPath, target) => {
            const stat = fs.statSync(localPath);
            // the name it gets on the phone ("Keep both" gives another one)
            const name = path.posix.basename(target);

            if (stat.isDirectory()) {
              items.push({ name, folder: true, target, size: 0 });
              fs.readdirSync(localPath)
                .filter((child) => child !== '.DS_Store')
                .forEach((child) =>
                  walkLocal(
                    path.join(localPath, child),
                    path.posix.join(target, child)
                  )
                );
            } else {
              items.push({ name, size: stat.size, target, date: stat.mtimeMs });
            }
          };

          walkLocal(
            source,
            path.posix.join(
              destination,
              renames?.[source] || path.basename(source)
            )
          );
        }
      });
    } catch (e) {
      const result = fail(e.code || 'ErrorLocalFileRead', e.message);

      onError(result);

      return result;
    }

    const files = items.filter((item) => !item.folder);
    const total = files.reduce((sum, item) => sum + item.size, 0);

    if (fakeTransferProblem === 'storageFull' && !download) {
      const result = fail('ErrorStorageFull', 'storage full');

      onError(result);

      return result;
    }

    if (preprocessFiles) {
      for (const item of files) {
        onPreprocess({
          fullPath: item.target,
          size: item.size,
          name: item.name,
        });
        // eslint-disable-next-line no-await-in-loop
        await later(null, 18);
      }
    }

    // time runs faster than the bytes, so a copy of gigabytes takes seconds
    const timeScale = Math.max(1, total / speed / 9);
    const startedAt = Date.now();
    let sent = 0;
    let filesSent = 0;
    let stalled = false;

    const progress = (item, activeSent) =>
      onProgress({
        fullPath: item.target,
        name: item.name,
        elapsedTime: Date.now() - startedAt,
        speed:
          Math.round((speed / MB) * (0.85 + Math.random() * 0.3) * 100) / 100,
        totalFiles: preprocessFiles ? files.length : 0,
        totalDirectories: 0,
        filesSent,
        filesSentProgress: files.length ? (filesSent / files.length) * 100 : 0,
        activeFileSize: {
          total: item.size,
          sent: activeSent,
          progress: item.size ? (activeSent / item.size) * 100 : 100,
        },
        bulkFileSize: {
          total: preprocessFiles ? total : 0,
          sent,
          progress: total ? (sent / total) * 100 : 100,
        },
      });

    for (let index = 0; index < items.length; index += 1) {
      const item = items[index];
      // between two files: the only place a copy stops
      const stop = cancelled();

      if (stop) {
        return stop;
      }

      if (item.folder) {
        if (download) {
          fs.mkdirSync(item.target, { recursive: true });
        } else {
          const parts = splitPath(item.target);
          const parent = nodeAt(storageId, `/${parts.slice(0, -1).join('/')}`);

          if (parent?.isFolder && !parent.children.has(item.name)) {
            parent.children.set(item.name, folder(item.name));
          }
        }

        // eslint-disable-next-line no-continue
        continue;
      }

      let activeSent = 0;

      while (activeSent < item.size) {
        const step = Math.max(1, (speed * timeScale) / 10);
        const before = activeSent;

        activeSent = Math.min(item.size, activeSent + step);
        sent = Math.min(total, sent + (activeSent - before));

        const fraction = total ? sent / total : 1;

        if (fakeTransferProblem === 'stall' && !stalled && fraction > 0.4) {
          // the phone stops answering for a while, then goes on
          stalled = true;
          // eslint-disable-next-line no-await-in-loop
          await later(null, 9000);
        }

        if (fakeTransferProblem === 'fail' && fraction > 0.6) {
          const result = fail(
            download ? 'ErrorFileObjectRead' : 'ErrorSendObject',
            'Simulated: the phone disconnected'
          );

          onError(result);

          return result;
        }

        progress(item, activeSent);
        // eslint-disable-next-line no-await-in-loop
        await later(null, 100);
      }

      try {
        if (download) {
          fs.mkdirSync(path.dirname(item.target), { recursive: true });
          fs.writeFileSync(item.target, contentFor(item.name, index));

          if (item.date) {
            fs.utimesSync(item.target, new Date(), new Date(item.date));
          }
        } else {
          const parts = splitPath(item.target);
          const parent = nodeAt(storageId, `/${parts.slice(0, -1).join('/')}`);

          parent?.children?.set(
            item.name,
            file(item.name, item.size, item.date || Date.now())
          );
        }
      } catch (e) {
        const result = fail('ErrorLocalFileRead', e.message);

        onError(result);

        return result;
      }

      filesSent += 1;
      progress(item, item.size);
    }

    onCompleted();

    return ok(true);
  }
}

export const fakeKalam = new FakeKalam();
