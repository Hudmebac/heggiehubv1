import { promises as fs } from 'node:fs';
import path from 'node:path';
import {
  getBlobStore,
  READ_TIMEOUT_MS,
  storageMode,
  StoreError,
  withTimeout,
  WRITE_TIMEOUT_MS,
} from '@/lib/project-store';

// Uploaded screenshots use the same two places as the entries: Netlify Blobs
// on the live site, and .data on a local machine.

const SHOT_DIR = path.join(process.cwd(), '.data', 'shots');
const blobKey = (key: string) => `shots/${key}`;

const TYPES: Record<string, string> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  gif: 'image/gif',
};

// Only keys this site made are served, so a path cannot reach outside the store.
export const shotKeyPattern = /^[a-z0-9-]+\.(jpg|jpeg|png|webp|gif)$/;

export const contentTypeFor = (key: string) =>
  TYPES[key.split('.').pop()?.toLowerCase() ?? ''] ?? 'application/octet-stream';

// Turn a stored link back into a key. Only links this site makes are accepted.
export function shotKeyFromUrl(url: string): string | null {
  const match = /^\/api\/shots\/([^/]+)$/.exec(url);
  if (!match || !shotKeyPattern.test(match[1])) return null;
  return match[1];
}

export async function deleteShot(key: string): Promise<boolean> {
  if (storageMode() === 'blobs') {
    try {
      const store = await getBlobStore();
      await withTimeout(
        store.delete(blobKey(key)),
        WRITE_TIMEOUT_MS,
        'The store did not answer in time.'
      );
      const check = await withTimeout(
        store.get(blobKey(key), { type: 'arrayBuffer' }),
        READ_TIMEOUT_MS,
        'The store did not answer in time.'
      );
      return check === null;
    } catch {
      return false;
    }
  }

  try {
    await fs.unlink(path.join(SHOT_DIR, key));
    return true;
  } catch (error) {
    // A file that is already gone counts as deleted.
    return (error as NodeJS.ErrnoException)?.code === 'ENOENT';
  }
}

// A file is only removed when it is older than this, so a picture inside an open
// form is never touched.
export const ORPHAN_GRACE_MS = 60 * 60 * 1000;

// Every key starts with the upload time in base 36, such as "mxkopw4b-ab12cd34.jpg".
// A key with no time in it counts as new, so it is never deleted.
export function uploadedAt(key: string): number | null {
  const stamp = key.split('-')[0];
  if (!/^[0-9a-z]{6,10}$/.test(stamp)) return null;

  const value = parseInt(stamp, 36);
  if (!Number.isFinite(value) || value < 1_500_000_000_000 || value > Date.now() + 86_400_000) {
    return null;
  }
  return value;
}

// Every file the store holds, ready to be checked against the entries.
export async function listShotKeys(): Promise<string[]> {
  if (storageMode() === 'blobs') {
    try {
      const store = await getBlobStore();
      const list = await withTimeout(
        store.list({ prefix: 'shots/' }),
        READ_TIMEOUT_MS,
        'The store did not answer in time.'
      );
      return list.blobs
        .map((blob) => blob.key.replace(/^shots\//, ''))
        .filter((key) => shotKeyPattern.test(key));
    } catch {
      return [];
    }
  }

  try {
    const names = await fs.readdir(SHOT_DIR);
    return names.filter((key) => shotKeyPattern.test(key));
  } catch {
    return [];
  }
}

// Remove the files behind a list of links. Returns how many stayed behind.
export async function deleteShotsByUrl(urls: string[]): Promise<number> {
  let failed = 0;

  for (const url of urls) {
    const key = shotKeyFromUrl(url);
    if (!key) continue;
    if (!(await deleteShot(key))) failed += 1;
  }

  return failed;
}

const errorText = (error: unknown) =>
  error instanceof Error ? error.message : 'The image store could not be reached.';

export async function saveShot(key: string, bytes: Uint8Array): Promise<void> {
  if (storageMode() === 'blobs') {
    try {
      const store = await getBlobStore();
      await withTimeout(
        store.set(blobKey(key), bytes.buffer as ArrayBuffer),
        WRITE_TIMEOUT_MS,
        'The store did not answer in time.'
      );

      const check = await withTimeout(
        store.get(blobKey(key), { type: 'arrayBuffer' }),
        READ_TIMEOUT_MS,
        'The store did not answer in time.'
      );
      if (!check || check.byteLength !== bytes.byteLength) {
        throw new StoreError('The store did not keep the image.');
      }
      return;
    } catch (error) {
      if (error instanceof StoreError) throw error;
      throw new StoreError(errorText(error));
    }
  }

  try {
    await fs.mkdir(SHOT_DIR, { recursive: true });
    await fs.writeFile(path.join(SHOT_DIR, key), bytes);

    const stat = await fs.stat(path.join(SHOT_DIR, key));
    if (stat.size !== bytes.byteLength) {
      throw new StoreError('The image was not written in full.');
    }
  } catch (error) {
    if (error instanceof StoreError) throw error;
    throw new StoreError(errorText(error));
  }
}

export async function readShot(key: string): Promise<Uint8Array | null> {
  if (storageMode() === 'blobs') {
    try {
      const store = await getBlobStore();
      const data = await withTimeout(
        store.get(blobKey(key), { type: 'arrayBuffer' }),
        READ_TIMEOUT_MS,
        'The store did not answer in time.'
      );
      return data ? new Uint8Array(data) : null;
    } catch {
      return null;
    }
  }

  try {
    return new Uint8Array(await fs.readFile(path.join(SHOT_DIR, key)));
  } catch {
    return null;
  }
}
