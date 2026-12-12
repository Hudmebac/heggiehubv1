import { promises as fs } from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { seedEntries } from '@/lib/entries';
import type { Entry } from '@/types/entry';

// Entries live in Netlify Blobs when the site runs on Netlify. On a local
// machine, with no Netlify runtime, they live in a JSON file inside .data.

const STORE_NAME = 'heggiehub';
const ENTRIES_KEY = 'entries';
const SECRET_KEY = 'admin-secret';

const DATA_DIR = path.join(process.cwd(), '.data');
const ENTRIES_FILE = path.join(DATA_DIR, 'entries.json');
const SECRET_FILE = path.join(DATA_DIR, 'secret.txt');

export type StorageMode = 'blobs' | 'file';

export type EntriesResult = {
  entries: Entry[];
  storage: StorageMode;
  // Set when the live store could not be read. The list is then the seed copy
  // and nothing can be saved.
  storeError: string | null;
};

// A save that reached the code but did not reach the store.
export class StoreError extends Error {}

export function storageMode(): StorageMode {
  return process.env.NETLIFY_BLOBS_CONTEXT || process.env.NETLIFY === 'true' ? 'blobs' : 'file';
}

const errorText = (error: unknown) =>
  error instanceof Error ? error.message : 'The store could not be reached.';

// Netlify kills a function that runs too long. The server waits on the store for
// a short time only. If the store does not answer, the code moves on and says so.
export const READ_TIMEOUT_MS = 4000;
export const WRITE_TIMEOUT_MS = 8000;

export async function withTimeout<T>(
  work: Promise<T>,
  ms: number,
  message: string
): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;

  const guard = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new StoreError(message)), ms);
  });

  try {
    return await Promise.race([work, guard]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

export async function getBlobStore() {
  const { getStore } = await import('@netlify/blobs');
  return getStore(STORE_NAME);
}

async function readFileEntries(): Promise<Entry[] | null> {
  try {
    const raw = await fs.readFile(ENTRIES_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) return parsed as Entry[];
  } catch {
    // No file yet, or a broken file.
  }
  return null;
}

async function writeFileEntries(entries: Entry[]): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.writeFile(ENTRIES_FILE, JSON.stringify(entries, null, 2), 'utf8');
}

// Read the list, and say plainly where it came from.
export async function getEntriesWithStatus(): Promise<EntriesResult> {
  if (storageMode() === 'blobs') {
    try {
      const store = await getBlobStore();
      const stored = await withTimeout(
        store.get(ENTRIES_KEY, { type: 'json' }),
        READ_TIMEOUT_MS,
        'The store did not answer in time.'
      );
      if (Array.isArray(stored)) {
        // Skip anything that is not an object, so one bad record cannot break a page.
        const clean = stored.filter((item) => item && typeof item === 'object');
        return { entries: clean as Entry[], storage: 'blobs', storeError: null };
      }

      const seed = seedEntries();
      await withTimeout(
        store.setJSON(ENTRIES_KEY, seed),
        WRITE_TIMEOUT_MS,
        'The store did not answer in time.'
      );
      return { entries: seed, storage: 'blobs', storeError: null };
    } catch (error) {
      // The public page still needs a list, but the admin page must not pretend
      // that a save will be kept.
      return { entries: seedEntries(), storage: 'blobs', storeError: errorText(error) };
    }
  }

  try {
    const fromFile = await readFileEntries();
    if (fromFile) {
      const clean = fromFile.filter((item) => item && typeof item === 'object');
      return { entries: clean, storage: 'file', storeError: null };
    }

    const seed = seedEntries();
    await writeFileEntries(seed);
    return { entries: seed, storage: 'file', storeError: null };
  } catch (error) {
    return { entries: seedEntries(), storage: 'file', storeError: errorText(error) };
  }
}

// The public page only needs the list. A broken store falls back to the seed.
export async function getEntries(): Promise<Entry[]> {
  return (await getEntriesWithStatus()).entries;
}

// Write the list, then read it back. A write that is not there afterwards is a
// failed save, not a quiet success.
export async function saveEntries(entries: Entry[]): Promise<void> {
  if (storageMode() === 'blobs') {
    try {
      const store = await getBlobStore();
      await withTimeout(
        store.setJSON(ENTRIES_KEY, entries),
        WRITE_TIMEOUT_MS,
        'The store did not answer in time, so the change was not saved.'
      );

      const check = await withTimeout(
        store.get(ENTRIES_KEY, { type: 'json' }),
        READ_TIMEOUT_MS,
        'The store did not answer in time, so the change was not saved.'
      );
      if (!Array.isArray(check) || check.length !== entries.length) {
        throw new StoreError('The store did not keep the change.');
      }
      return;
    } catch (error) {
      if (error instanceof StoreError) throw error;
      throw new StoreError(errorText(error));
    }
  }

  await writeFileEntries(entries);

  const check = await readFileEntries();
  if (!check || check.length !== entries.length) {
    throw new StoreError('The local file did not keep the change.');
  }
}

// The cookie signing key belongs to this site only. It is made on first use
// and kept in the store, so no secret needs to go into the repo.
export async function getAdminSecret(): Promise<string> {
  if (storageMode() === 'blobs') {
    try {
      const store = await getBlobStore();
      const existing = await withTimeout(
        store.get(SECRET_KEY, { type: 'text' }),
        READ_TIMEOUT_MS,
        'The store did not answer in time.'
      );
      if (existing) return existing;

      const created = randomUUID();
      await withTimeout(
        store.set(SECRET_KEY, created),
        WRITE_TIMEOUT_MS,
        'The store did not answer in time.'
      );
      return created;
    } catch (error) {
      throw new StoreError(errorText(error));
    }
  }

  try {
    const existing = (await fs.readFile(SECRET_FILE, 'utf8')).trim();
    if (existing) return existing;
  } catch {
    // No secret yet.
  }

  const created = randomUUID();
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.writeFile(SECRET_FILE, created, 'utf8');
  return created;
}
