'use client';

import { useState } from 'react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { PROJECT_ICON_NAMES } from '@/components/project-icons';
import { adminHeaders } from '@/lib/admin-token';
import type { Entry, EntrySection } from '@/types/entry';

interface ProjectFormProps {
  initial: Entry;
  isNew: boolean;
  saving: boolean;
  error?: string | null;
  onCancel: () => void;
  onSubmit: (entry: Entry) => void;
}

const splitComma = (value: string) =>
  value
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean);

export function ProjectForm({
  initial,
  isNew,
  saving,
  error,
  onCancel,
  onSubmit,
}: ProjectFormProps) {
  const [form, setForm] = useState<Entry>(initial);
  const [tags, setTags] = useState(initial.tags.join(', '));
  const [shots, setShots] = useState<string[]>(initial.shots);
  const [cover, setCover] = useState<string>(initial.cover ?? '');
  const [yearText, setYearText] = useState(String(initial.year ?? ''));
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const set = <K extends keyof Entry>(key: K, value: Entry[K]) =>
    setForm((current) => ({ ...current, [key]: value }));

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const year = yearText.trim();
    onSubmit({
      ...form,
      title: form.title.trim(),
      tags: splitComma(tags),
      shots,
      cover,
      year: year ? Number(year) || null : null,
    });
  };

  const removeShot = async (shot: string) => {
    setShots((current) => current.filter((item) => item !== shot));
    if (cover === shot) setCover('');

    // A picture uploaded just now is not in the saved entry, so remove the file here.
    // A picture from the saved entry is removed when the entry is saved.
    if (!initial.shots.includes(shot)) {
      const response = await fetch('/api/admin/shots', {
        method: 'DELETE',
        headers: adminHeaders({ 'content-type': 'application/json' }),
        body: JSON.stringify({ url: shot }),
      });

      if (!response.ok) {
        setUploadError('The picture left the form, but the file could not be deleted.');
      }
    }
  };

  // The image goes to the store first. The entry only keeps the short link.
  const uploadShot = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setUploading(true);
    setUploadError(null);

    const body = new FormData();
    body.append('file', file);

    const response = await fetch('/api/admin/upload', {
      method: 'POST',
      body,
      headers: adminHeaders(),
    });
    const data = await response.json().catch(() => ({}));
    setUploading(false);
    event.target.value = '';

    if (!response.ok || typeof data.url !== 'string') {
      setUploadError(data.error || 'The image did not upload. Try again.');
      return;
    }

    setShots((current) => [...current, data.url]);
  };

  return (
    <Dialog open onOpenChange={(open) => !open && onCancel()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-[720px]">
        <DialogHeader>
          <DialogTitle>{isNew ? 'Add an entry' : 'Edit an entry'}</DialogTitle>
          <DialogDescription>
            An entry is one project or one tool on the shelf.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={submit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <Label htmlFor="title">Title</Label>
              <Input
                id="title"
                value={form.title}
                onChange={(event) => set('title', event.target.value)}
                required
              />
            </div>

            <div>
              <Label htmlFor="type">Type</Label>
              <Select
                value={form.type}
                onValueChange={(value) => {
                  const type = value as Entry['type'];
                  setForm((current) => ({
                    ...current,
                    type,
                    section: type === 'tool' ? 'tools' : current.section === 'tools' ? 'projects' : current.section,
                  }));
                }}
              >
                <SelectTrigger id="type">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="feature">Project</SelectItem>
                  <SelectItem value="tool">Tool</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="section">Shelf tab</Label>
              <Select
                value={form.section}
                disabled={form.type === 'tool'}
                onValueChange={(value) => set('section', value as EntrySection)}
              >
                <SelectTrigger id="section">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="projects">Projects</SelectItem>
                  <SelectItem value="play-area">Play area</SelectItem>
                  {form.type === 'tool' ? <SelectItem value="tools">Tools</SelectItem> : null}
                </SelectContent>
              </Select>
            </div>

            <div className="sm:col-span-2">
              <Label htmlFor="tagline">Short line (shown on the card)</Label>
              <Input
                id="tagline"
                value={form.tagline}
                onChange={(event) => set('tagline', event.target.value)}
              />
            </div>

            <div className="sm:col-span-2">
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                rows={3}
                value={form.description}
                onChange={(event) => set('description', event.target.value)}
              />
            </div>

            <div className="sm:col-span-2">
              <Label htmlFor="moreInfo">More info (one paragraph per line)</Label>
              <Textarea
                id="moreInfo"
                rows={3}
                value={form.moreInfo}
                onChange={(event) => set('moreInfo', event.target.value)}
              />
            </div>

            <div>
              <Label htmlFor="kind">Badge</Label>
              <Input
                id="kind"
                placeholder="Game, Web App, Research"
                value={form.kind}
                onChange={(event) => set('kind', event.target.value)}
              />
            </div>

            <div>
              <Label htmlFor="room">Room on the floor plan</Label>
              <Input
                id="room"
                value={form.room}
                onChange={(event) => set('room', event.target.value)}
              />
            </div>

            <div>
              <Label htmlFor="year">Year</Label>
              <Input
                id="year"
                inputMode="numeric"
                value={yearText}
                onChange={(event) => setYearText(event.target.value)}
              />
            </div>

            <div>
              <Label htmlFor="icon">Icon</Label>
              <Select value={form.iconName} onValueChange={(value) => set('iconName', value)}>
                <SelectTrigger id="icon">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {PROJECT_ICON_NAMES.map((name) => (
                    <SelectItem key={name} value={name}>
                      {name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="sm:col-span-2">
              <Label htmlFor="tags">Tags (comma separated)</Label>
              <Input id="tags" value={tags} onChange={(event) => setTags(event.target.value)} />
            </div>

            <div>
              <Label htmlFor="liveUrl">Live link</Label>
              <Input
                id="liveUrl"
                value={form.liveUrl}
                onChange={(event) => set('liveUrl', event.target.value)}
              />
            </div>

            <div>
              <Label htmlFor="repoUrl">Code link</Label>
              <Input
                id="repoUrl"
                value={form.repoUrl}
                onChange={(event) => set('repoUrl', event.target.value)}
              />
            </div>

            <div className="sm:col-span-2">
              <Label htmlFor="shot-file">Screenshots</Label>

              {shots.length > 0 ? (
                <ul className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {shots.map((shot) => {
                    const isCover = (cover || shots[0]) === shot;
                    return (
                      <li
                        key={shot}
                        className="relative overflow-hidden rounded-md border bg-muted"
                      >
                        <img
                          src={shot}
                          alt=""
                          className="aspect-[16/10] w-full object-cover object-top"
                        />
                        {isCover ? (
                          <span className="absolute left-1 top-1 rounded-full bg-accent px-2 py-0.5 text-[11px] font-semibold text-accent-foreground shadow">
                            Cover
                          </span>
                        ) : null}
                        <div className="flex items-center justify-between gap-1 bg-card px-1 py-1">
                          <button
                            type="button"
                            onClick={() => setCover(shot)}
                            disabled={isCover}
                            className="rounded px-1 py-0.5 text-[11px] font-medium underline underline-offset-2 disabled:no-underline disabled:opacity-50"
                          >
                            Use as cover
                          </button>
                          <button
                            type="button"
                            onClick={() => removeShot(shot)}
                            className="rounded px-1 py-0.5 text-[11px] font-medium text-destructive underline underline-offset-2"
                            aria-label={`Remove screenshot ${shot}`}
                          >
                            Remove
                          </button>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <p className="mt-2 text-sm text-muted-foreground">No screenshots yet.</p>
              )}

              <div className="mt-3 flex flex-wrap items-center gap-3">
                <Input
                  id="shot-file"
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  disabled={uploading}
                  onChange={uploadShot}
                  className="max-w-xs"
                />
                {uploading ? (
                  <span className="text-sm text-muted-foreground">Uploading…</span>
                ) : null}
              </div>
              <p className="mt-2 text-xs text-muted-foreground">
                PNG, JPG or WebP, up to 5 MB. The cover is the picture on the card. Press Save at
                the bottom to keep the change.
              </p>
              {uploadError ? (
                <p role="alert" className="mt-2 text-sm font-medium text-destructive">
                  Not uploaded. {uploadError}
                </p>
              ) : null}
            </div>

            <div className="sm:col-span-2">
              <Label htmlFor="coverNote">Note when there is no screenshot</Label>
              <Input
                id="coverNote"
                value={form.coverNote}
                onChange={(event) => set('coverNote', event.target.value)}
              />
            </div>
          </div>

          {error ? (
            <p
              role="alert"
              className="rounded-md border border-destructive bg-destructive/10 p-3 text-sm font-medium text-destructive"
            >
              Not saved. {error}
            </p>
          ) : null}

          <DialogFooter className="gap-2">
            <Button type="button" variant="outline" onClick={onCancel} disabled={saving}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? 'Saving…' : isNew ? 'Add entry' : 'Save changes'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
