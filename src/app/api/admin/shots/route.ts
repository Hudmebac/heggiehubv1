import { NextResponse } from 'next/server';
import { isAdminRequest } from '@/lib/admin-auth';
import { deleteShot, shotKeyFromUrl } from '@/lib/shot-store';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function DELETE(request: Request) {
  if (!(await isAdminRequest(request))) {
    return NextResponse.json({ error: 'Not signed in.' }, { status: 401 });
  }

  const body = (await request.json().catch(() => ({}))) as { url?: unknown };
  const url = typeof body.url === 'string' ? body.url : '';
  const key = shotKeyFromUrl(url);

  // A picture from the repo, such as /shots/zoomzac/01.jpg, is not ours to delete.
  if (!key) {
    return NextResponse.json({ deleted: false, reason: 'That picture is not an upload.' });
  }

  const deleted = await deleteShot(key);
  if (!deleted) {
    return NextResponse.json({ deleted: false, error: 'The file could not be deleted.' }, { status: 500 });
  }

  return NextResponse.json({ deleted: true });
}
