import { randomUUID } from 'node:crypto';
import { NextResponse } from 'next/server';
import { isAdminRequest } from '@/lib/admin-auth';
import { saveShot } from '@/lib/shot-store';
import { StoreError } from '@/lib/project-store';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const MAX_BYTES = 5 * 1024 * 1024;

const EXTENSIONS: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

export async function POST(request: Request) {
  if (!(await isAdminRequest(request))) {
    return NextResponse.json({ error: 'Not signed in.' }, { status: 401 });
  }

  let file: FormDataEntryValue | null = null;
  try {
    const form = await request.formData();
    file = form.get('file');
  } catch {
    return NextResponse.json({ error: 'No image was sent.' }, { status: 400 });
  }

  if (!(file instanceof File)) {
    return NextResponse.json({ error: 'No image was sent.' }, { status: 400 });
  }

  const extension = EXTENSIONS[file.type];
  if (!extension) {
    return NextResponse.json({ error: 'Use a PNG, JPG or WebP image.' }, { status: 400 });
  }

  if (file.size === 0) {
    return NextResponse.json({ error: 'That file is empty.' }, { status: 400 });
  }

  if (file.size > MAX_BYTES) {
    return NextResponse.json({ error: 'That image is larger than 5 MB.' }, { status: 400 });
  }

  const bytes = new Uint8Array(await file.arrayBuffer());
  const key = `${Date.now().toString(36)}-${randomUUID().slice(0, 8)}.${extension}`;

  try {
    await saveShot(key, bytes);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'The image was not saved.';
    const status = error instanceof StoreError ? 500 : 400;
    return NextResponse.json(
      { saved: false, storeBroken: status === 500, error: message },
      { status }
    );
  }

  return NextResponse.json({ saved: true, url: `/api/shots/${key}` }, { status: 201 });
}
