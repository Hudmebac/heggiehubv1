import { NextResponse } from 'next/server';
import { isAdminRequest } from '@/lib/admin-auth';
import {
  getEntriesWithStatus,
  saveEntries,
  storageMode,
  StoreError,
} from '@/lib/project-store';
import { normalizeEntry, uniqueId } from '@/lib/entries';
import { deleteShotsByUrl } from '@/lib/shot-store';
import type { Entry } from '@/types/entry';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

async function denied(request: Request) {
  if (await isAdminRequest(request)) return null;
  return NextResponse.json({ error: 'Not signed in.' }, { status: 401 });
}

function failed(error: unknown, storage: 'blobs' | 'file') {
  if (error instanceof StoreError) {
    return NextResponse.json(
      { saved: false, storage, error: error.message, storeBroken: true },
      { status: 500 }
    );
  }

  const message = error instanceof Error ? error.message : 'Could not save the entry.';
  return NextResponse.json({ saved: false, storage, error: message }, { status: 400 });
}

export async function GET(request: Request) {
  const blocked = await denied(request);
  if (blocked) return blocked;

  const result = await getEntriesWithStatus();
  return NextResponse.json(result);
}

export async function POST(request: Request) {
  const blocked = await denied(request);
  if (blocked) return blocked;

  const storage = storageMode();

  try {
    const body = await request.json();
    const fields = normalizeEntry(body);
    const { entries } = await getEntriesWithStatus();
    const entry: Entry = { ...fields, id: uniqueId(entries, fields.title) };
    await saveEntries([...entries, entry]);
    return NextResponse.json({ entry, saved: true, storage }, { status: 201 });
  } catch (error) {
    return failed(error, storage);
  }
}

export async function PUT(request: Request) {
  const blocked = await denied(request);
  if (blocked) return blocked;

  const storage = storageMode();

  try {
    const body = (await request.json()) as Record<string, unknown>;
    const id = typeof body.id === 'string' ? body.id : '';
    const { entries } = await getEntriesWithStatus();
    const index = entries.findIndex((entry) => entry.id === id);
    if (index === -1) {
      return NextResponse.json(
        { saved: false, storage, error: 'That entry no longer exists.' },
        { status: 404 }
      );
    }

    const fields = normalizeEntry(body);
    const previous = entries[index];
    const updated: Entry = { ...fields, id };
    const next = [...entries];
    next[index] = updated;
    await saveEntries(next);

    // Pictures that the entry no longer uses are removed from the store.
    const dropped = previous.shots.filter((shot) => !updated.shots.includes(shot));
    const failed = dropped.length > 0 ? await deleteShotsByUrl(dropped) : 0;

    return NextResponse.json({
      entry: updated,
      saved: true,
      storage,
      ...(failed > 0 ? { warning: `${failed} image file(s) could not be deleted.` } : {}),
    });
  } catch (error) {
    return failed(error, storage);
  }
}

export async function DELETE(request: Request) {
  const blocked = await denied(request);
  if (blocked) return blocked;

  const storage = storageMode();

  try {
    const body = (await request.json()) as Record<string, unknown>;
    const id = typeof body.id === 'string' ? body.id : '';
    const { entries } = await getEntriesWithStatus();
    if (!entries.some((entry) => entry.id === id)) {
      return NextResponse.json(
        { saved: false, storage, error: 'That entry no longer exists.' },
        { status: 404 }
      );
    }

    const target = entries.find((entry) => entry.id === id);
    await saveEntries(entries.filter((entry) => entry.id !== id));

    const failed = target ? await deleteShotsByUrl(target.shots) : 0;
    return NextResponse.json({
      saved: true,
      storage,
      ...(failed > 0 ? { warning: `${failed} image file(s) could not be deleted.` } : {}),
    });
  } catch (error) {
    return failed(error, storage);
  }
}
