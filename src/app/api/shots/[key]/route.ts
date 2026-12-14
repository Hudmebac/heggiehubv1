import { NextResponse } from 'next/server';
import { contentTypeFor, readShot, shotKeyPattern } from '@/lib/shot-store';

export const runtime = 'nodejs';

// Screenshots are public: the shelf shows them to every visitor.
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ key: string }> }
) {
  const { key } = await params;

  if (!shotKeyPattern.test(key)) {
    return new NextResponse('Not found', { status: 404 });
  }

  const bytes = await readShot(key);
  if (!bytes) {
    return new NextResponse('Not found', { status: 404 });
  }

  // Copy into a plain ArrayBuffer so the body type is clear for the fetch types.
  const body = new Uint8Array(bytes).buffer;

  return new NextResponse(body, {
    headers: {
      'content-type': contentTypeFor(key),
      'cache-control': 'public, max-age=31536000, immutable',
    },
  });
}
