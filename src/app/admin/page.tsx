'use client';

import { useCallback, useEffect, useState } from 'react';
import { Header } from '@/components/header';
import { Footer } from '@/components/footer';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { adminHeaders, clearToken, saveToken } from '@/lib/admin-token';
import { ProjectForm } from './project-form';
import type { Entry } from '@/types/entry';

const blankEntry: Entry = {
  id: '',
  title: '',
  description: '',
  tagline: '',
  moreInfo: '',
  tags: [],
  kind: '',
  room: '',
  year: null,
  repoUrl: '',
  liveUrl: '',
  type: 'feature',
  section: 'projects',
  iconName: 'Package',
  shots: [],
  cover: '',
  coverNote: '',
  checkedOn: '',
};

// Kept for the visit only, so a reload does not lose the word.
const DOBBER_KEY = 'heggiehub-admin-dobber';

const sectionLabel: Record<Entry['section'], string> = {
  projects: 'Projects',
  'play-area': 'Play area',
  tools: 'Tools',
};

type Failure = { title: string; message: string; storeBroken: boolean };

export default function AdminPage() {
  const [email, setEmail] = useState('');
  const [signedIn, setSignedIn] = useState(false);
  const [checking, setChecking] = useState(true);
  const [entries, setEntries] = useState<Entry[]>([]);
  const [storage, setStorage] = useState<'blobs' | 'file' | ''>('');
  const [storeError, setStoreError] = useState<string | null>(null);
  const [failure, setFailure] = useState<Failure | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [dobber, setDobber] = useState(false);
  const [busy, setBusy] = useState(false);
  const [draft, setDraft] = useState<Entry | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [orphans, setOrphans] = useState<{ key: string; url: string }[] | null>(null);
  const [orphanNew, setOrphanNew] = useState(0);
  const [orphanBusy, setOrphanBusy] = useState(false);
  const [orphanError, setOrphanError] = useState<string | null>(null);
  const { toast } = useToast();

  const load = useCallback(async (): Promise<{ ok: boolean; note: string }> => {
    const response = await fetch('/api/admin/projects', {
      cache: 'no-store',
      headers: adminHeaders(),
    });
    if (response.status === 401) {
      clearToken();
      setSignedIn(false);
      setEntries([]);
      return { ok: false, note: 'The server did not accept the sign-in (401).' };
    }

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      const message = data.error || 'Try again in a moment.';
      setFailure({
        title: 'The list did not load',
        message,
        storeBroken: false,
      });
      return { ok: false, note: `The list did not load (${response.status}). ${message}` };
    }

    setSignedIn(true);
    setEntries(Array.isArray(data.entries) ? data.entries : []);
    setStorage(data.storage === 'blobs' ? 'blobs' : 'file');
    setStoreError(typeof data.storeError === 'string' && data.storeError ? data.storeError : null);
    return { ok: true, note: '' };
  }, []);

  useEffect(() => {
    load().finally(() => setChecking(false));
  }, [load]);

  useEffect(() => {
    try {
      setDobber(window.sessionStorage.getItem(DOBBER_KEY) === '1');
    } catch {
      // A browser with storage blocked still works.
    }
  }, []);

  const handleLogin = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy(true);
    const response = await fetch('/api/admin/login', {
      method: 'POST',
      headers: adminHeaders({ 'content-type': 'application/json' }),
      body: JSON.stringify({ email }),
    });
    const data = await response.json().catch(() => ({}));
    setBusy(false);

    if (!response.ok) {
      const message = data.error || 'Could not sign in.';
      setLoginError(message);
      toast({ variant: 'destructive', title: 'Error', description: message });
      setEmail('');
      return;
    }

    setLoginError(null);
    setEmail('');

    if (typeof data.token === 'string' && data.token) saveToken(data.token);

    const result = await load();
    if (!result.ok) {
      const message = `Signed in, but the admin page did not open. ${result.note}`;
      setLoginError(message);
      toast({ variant: 'destructive', title: 'Not open', description: message });
      return;
    }

    // The email address shows the word. The number only opens the page.
    const showWord = data.via === 'email';
    setDobber(showWord);
    try {
      if (showWord) {
        window.sessionStorage.setItem(DOBBER_KEY, '1');
      } else {
        window.sessionStorage.removeItem(DOBBER_KEY);
      }
    } catch {
      // A browser with storage blocked still works.
    }

    toast({
      title: showWord ? 'DOBBER' : 'Signed in',
      description: showWord ? 'Authentication successful.' : 'The admin page is open.',
    });
  };

  const handleLogout = async () => {
    await fetch('/api/admin/logout', { method: 'POST' });
    clearToken();
    setSignedIn(false);
    setEntries([]);
    setFailure(null);
    setDobber(false);
    try {
      window.sessionStorage.removeItem(DOBBER_KEY);
    } catch {
      // A browser with storage blocked still works.
    }
    toast({ title: 'Logged out', description: 'You have been logged out.' });
  };

  // A save only counts when the server says it reached the store.
  const reportSave = (
    data: { saved?: boolean; storage?: string; error?: string; storeBroken?: boolean; warning?: string },
    title: string
  ) => {
    const kept = data.saved === true;
    const live = data.storage === 'blobs';

    if (!kept) {
      const message = data.error || 'The change did not reach the store.';
      setFailure({ title, message, storeBroken: data.storeBroken === true });
      setFormError(message);
      toast({ variant: 'destructive', title: 'Not saved', description: message });
      return false;
    }

    setFailure(null);
    setFormError(null);
    if (data.warning) {
      toast({ variant: 'destructive', title: 'Saved with a problem', description: data.warning });
    }
    if (live) {
      toast({ title, description: 'Saved on the live site, so every visitor sees it.' });
    } else {
      toast({
        title: 'Saved on this machine only',
        description: 'The live site did not change. Only this computer has it.',
      });
    }
    return true;
  };

  const saveEntry = async (entry: Entry) => {
    setBusy(true);
    const response = await fetch('/api/admin/projects', {
      method: isNew ? 'POST' : 'PUT',
      headers: adminHeaders({ 'content-type': 'application/json' }),
      body: JSON.stringify(entry),
    });
    const data = await response.json().catch(() => ({ saved: false }));
    setBusy(false);

    const title = isNew ? 'Entry added' : 'Entry saved';
    if (!reportSave(data, title)) return;

    setDraft(null);
    setFormError(null);
    await load();
  };

  const deleteEntry = async (entry: Entry) => {
    if (!window.confirm(`Delete “${entry.title}”? This cannot be undone.`)) return;

    setBusy(true);
    const response = await fetch('/api/admin/projects', {
      method: 'DELETE',
      headers: adminHeaders({ 'content-type': 'application/json' }),
      body: JSON.stringify({ id: entry.id }),
    });
    const data = await response.json().catch(() => ({ saved: false }));
    setBusy(false);

    if (!reportSave(data, 'Entry deleted')) return;
    await load();
  };

  const findOrphans = async () => {
    setOrphanBusy(true);
    setOrphanError(null);

    const response = await fetch('/api/admin/orphans', {
      cache: 'no-store',
      headers: adminHeaders(),
    });
    const data = await response.json().catch(() => ({}));
    setOrphanBusy(false);

    if (!response.ok) {
      setOrphans(null);
      setOrphanError(data.error || 'The check did not finish.');
      return;
    }

    setOrphans(Array.isArray(data.orphans) ? data.orphans : []);
    setOrphanNew(Number(data.tooNew) || 0);
  };

  const removeOrphans = async () => {
    if (!orphans || orphans.length === 0) return;
    if (
      !window.confirm(
        `Delete ${orphans.length} unused screenshot file(s)? This cannot be undone.`
      )
    ) {
      return;
    }

    setOrphanBusy(true);
    const response = await fetch('/api/admin/orphans', {
      method: 'DELETE',
      headers: adminHeaders(),
    });
    const data = await response.json().catch(() => ({}));
    setOrphanBusy(false);

    if (!response.ok || typeof data.deleted !== 'number') {
      const message = data.error || 'The files were not deleted.';
      setOrphanError(message);
      toast({ variant: 'destructive', title: 'Not deleted', description: message });
      return;
    }

    toast({
      title: 'Unused files deleted',
      description:
        data.failed > 0
          ? `${data.deleted} file(s) removed. ${data.failed} stayed behind.`
          : `${data.deleted} file(s) removed.`,
    });
    await findOrphans();
  };

  const showAlert = Boolean(storeError) || failure !== null;
  const localOnly = storage === 'file';
  const nothingKept = Boolean(storeError) || failure?.storeBroken === true;

  return (
    <div className="flex flex-col min-h-screen">
      <Header />
      <main className="flex-grow container mx-auto section-padding">
        {checking ? (
          <p className="text-center text-muted-foreground">Checking your session…</p>
        ) : !signedIn ? (
          <div className="max-w-md mx-auto">
            <Card>
              <CardHeader>
                <CardTitle>Admin Login</CardTitle>
                <CardDescription>Enter your email address to manage content.</CardDescription>
              </CardHeader>
              <form onSubmit={handleLogin}>
                <CardContent>
                  <Input
                    type="text"
                    placeholder="Enter Email Address"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    autoComplete="username"
                    spellCheck={false}
                    required
                    className="w-full"
                  />
                  {loginError ? (
                    <p
                      role="alert"
                      className="mt-3 rounded-md border border-destructive bg-destructive/10 p-3 text-sm font-medium text-destructive"
                    >
                      {loginError}
                    </p>
                  ) : null}
                </CardContent>
                <CardFooter>
                  <Button type="submit" className="w-full" disabled={busy}>
                    {busy ? 'Checking…' : 'Login'}
                  </Button>
                </CardFooter>
              </form>
            </Card>
          </div>
        ) : (
          <div>
            <div className="flex flex-wrap justify-between items-center gap-3 mb-2">
              <h2 className="text-3xl">Admin Dashboard</h2>
              <div className="flex gap-2">
                <Button
                  onClick={() => {
                    setIsNew(true);
                    setFormError(null);
                    setDraft({ ...blankEntry });
                  }}
                >
                  Add entry
                </Button>
                <Button onClick={handleLogout} variant="outline">
                  Logout
                </Button>
              </div>
            </div>
            {dobber ? <p className="text-2xl font-bold mb-1">DOBBER</p> : null}

            {showAlert ? (
              <div
                role="alert"
                className="mb-6 rounded-md border-2 border-destructive bg-destructive/10 p-4 text-destructive"
              >
                <p className="text-base font-bold">Not saved.</p>
                {storeError ? (
                  <p className="mt-1 text-sm">
                    The live store could not be read: {storeError}
                  </p>
                ) : null}
                {failure ? (
                  <p className="mt-1 text-sm">
                    {failure.title} did not save: {failure.message}
                  </p>
                ) : null}
                {nothingKept ? (
                  <>
                    <p className="mt-2 text-sm font-medium">
                      Do not rely on this page. Nothing you change here is kept on the live site
                      until the store works.
                    </p>
                    <p className="mt-1 text-sm">
                      Check the Blobs setting for this site in Netlify, then try again.
                    </p>
                  </>
                ) : (
                  <p className="mt-2 text-sm font-medium">
                    Nothing changed on the live site. Fix the problem and press Save again.
                  </p>
                )}
              </div>
            ) : localOnly ? (
              <div
                role="status"
                className="mb-6 rounded-md border border-amber-500 bg-amber-500/10 p-4 text-amber-900 dark:text-amber-200"
              >
                <p className="text-base font-semibold">Saved on this machine only.</p>
                <p className="mt-1 text-sm">
                  The live site does not change. This page is not connected to Netlify.
                </p>
              </div>
            ) : (
              <div className="mb-6 rounded-md border border-emerald-600/40 bg-emerald-600/10 p-3 text-sm">
                <span className="font-semibold">Saves go to the live site.</span> Every visitor sees
                a change on their next visit.
              </div>
            )}

            <p className="text-sm text-muted-foreground mb-6">{entries.length} entries.</p>

            <Card>
              <CardHeader>
                <CardTitle>Projects and tools</CardTitle>
                <CardDescription>
                  Add an entry, change one, or delete one. The shelf and the floor plan update on
                  the next visit.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-2">
                {entries.length === 0 ? (
                  <p className="text-sm text-muted-foreground">
                    No entries yet. Press “Add entry” to make the first one.
                  </p>
                ) : (
                  entries.map((entry) => (
                    <div
                      key={entry.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-md border bg-card px-3 py-2"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium">{entry.title}</p>
                        <p className="truncate text-xs text-muted-foreground">
                          {entry.kind || entry.description || 'No description'}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        <Badge variant="outline" className="text-[11px]">
                          {sectionLabel[entry.section]}
                        </Badge>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setIsNew(false);
                            setFormError(null);
                            setDraft({ ...entry });
                          }}
                          disabled={busy}
                        >
                          Edit
                        </Button>
                        <Button
                          size="sm"
                          variant="destructive"
                          onClick={() => deleteEntry(entry)}
                          disabled={busy}
                        >
                          Delete
                        </Button>
                      </div>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>

            <Card className="mt-6">
              <CardHeader>
                <CardTitle>Unused screenshots</CardTitle>
                <CardDescription>
                  Files that no entry uses, such as a picture you uploaded and then cancelled. A
                  file that is newer than one hour stays, in case a form is still open.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex flex-wrap items-center gap-3">
                  <Button variant="outline" onClick={findOrphans} disabled={orphanBusy}>
                    {orphanBusy ? 'Checking…' : 'Check for unused files'}
                  </Button>
                  {orphans && orphans.length > 0 ? (
                    <Button variant="destructive" onClick={removeOrphans} disabled={orphanBusy}>
                      Delete {orphans.length} file{orphans.length === 1 ? '' : 's'}
                    </Button>
                  ) : null}
                </div>

                {orphans ? (
                  <p className="text-sm">
                    {orphans.length === 0
                      ? 'No unused files.'
                      : `${orphans.length} unused file${orphans.length === 1 ? '' : 's'} found.`}
                    {orphanNew > 0
                      ? ` ${orphanNew} file${orphanNew === 1 ? ' is' : 's are'} newer than one hour and will stay.`
                      : ''}
                  </p>
                ) : null}

                {orphanError ? (
                  <p role="alert" className="text-sm font-medium text-destructive">
                    Not checked. {orphanError}
                  </p>
                ) : null}
              </CardContent>
            </Card>
          </div>
        )}
      </main>
      <Footer />

      {draft ? (
        <ProjectForm
          initial={draft}
          isNew={isNew}
          saving={busy}
          error={formError}
          onCancel={() => {
            setDraft(null);
            setFormError(null);
          }}
          onSubmit={saveEntry}
        />
      ) : null}
    </div>
  );
}
