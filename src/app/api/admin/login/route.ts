import { NextResponse } from 'next/server';
import { signInKind, startSession } from '@/lib/admin-auth';
import { StoreError } from '@/lib/project-store';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function POST(request: Request) {
  let email = '';
  try {
    const body = (await request.json()) as { email?: unknown };
    email = typeof body.email === 'string' ? body.email : '';
  } catch {
    return NextResponse.json({ error: 'Nothing was sent.' }, { status: 400 });
  }

  if (!email.trim()) {
    return NextResponse.json({ error: 'Enter your email address.' }, { status: 400 });
  }

  const via = signInKind(email);
  if (!via) {
    return NextResponse.json({ error: 'That email or number is not allowed.' }, { status: 401 });
  }

  let token = '';
  try {
    token = await startSession();
  } catch (error) {
    if (error instanceof StoreError) {
      return NextResponse.json(
        {
          saved: false,
          storeBroken: true,
          error:
            'The live store is not reachable, so sign-in cannot work. Check the Blobs setting for this site in Netlify.',
        },
        { status: 503 }
      );
    }

    return NextResponse.json(
      { error: 'Could not start a session. Try again in a moment.' },
      { status: 500 }
    );
  }

  return NextResponse.json({ ok: true, via, token });
}
