import { allTheProjects, playAreaFeatures } from '@/data/projects';
import { PROJECT_ICONS, type ProjectIconName } from '@/components/project-icons';
import { projectSlug } from '@/lib/project-slug';
import type { Entry, EntrySection } from '@/types/entry';
import type { Project } from '@/types/project';

const PLAY_AREA = new Set(playAreaFeatures.map((project) => project.title));

// Find the stored name of an icon component.
function iconNameFor(icon: Project['icon']): ProjectIconName {
  if (icon) {
    for (const [name, component] of Object.entries(PROJECT_ICONS)) {
      if (component === icon) return name as ProjectIconName;
    }
  }
  return 'Package';
}

export function sectionFor(project: Project): EntrySection {
  if (project.type === 'tool') return 'tools';
  return PLAY_AREA.has(project.title) ? 'play-area' : 'projects';
}

export function entryFromProject(project: Project): Entry {
  return {
    id: projectSlug(project.title),
    title: project.title,
    description: project.description ?? '',
    tagline: project.tagline ?? '',
    moreInfo: project.moreInfo ?? '',
    tags: [...project.tags],
    kind: project.kind ?? '',
    room: project.room ?? '',
    year: project.year ?? null,
    repoUrl: project.repoUrl ?? '',
    liveUrl: project.liveUrl ?? '',
    type: project.type,
    section: sectionFor(project),
    iconName: iconNameFor(project.icon),
    shots: project.shots ?? (project.imageUrl ? [project.imageUrl] : []),
    cover: '',
    coverNote: project.coverNote ?? '',
    checkedOn: project.checkedOn ?? '',
  };
}

// The first read of an empty store fills it from the data file in the repo.
export function seedEntries(): Entry[] {
  return allTheProjects.map(entryFromProject);
}

// A stored entry can be older than the current shape. Read every list and text
// field with a guard, so one odd entry cannot stop the whole page.
export function toProject(entry: Entry): Project {
  const shots = Array.isArray(entry.shots) ? entry.shots.filter((shot) => typeof shot === 'string') : [];
  const cover = typeof entry.cover === 'string' ? entry.cover : '';
  const tags = Array.isArray(entry.tags) ? entry.tags : [];

  return {
    id: entry.id,
    title: entry.title || 'Untitled',
    description: entry.description || '',
    tagline: entry.tagline || undefined,
    moreInfo: entry.moreInfo || undefined,
    tags,
    kind: entry.kind || undefined,
    room: entry.room || undefined,
    year: entry.year ?? undefined,
    repoUrl: entry.repoUrl || undefined,
    liveUrl: entry.liveUrl || undefined,
    type: entry.type === 'tool' ? 'tool' : 'feature',
    section: entry.section || 'projects',
    iconName: entry.iconName,
    shots,
    imageUrl: cover || shots[0] || '',
    imageHint: '',
    coverNote: entry.coverNote || undefined,
    checkedOn: entry.checkedOn || undefined,
  };
}

const text = (value: unknown, max = 6000) =>
  typeof value === 'string' ? value.trim().slice(0, max) : '';

const list = (value: unknown) =>
  Array.isArray(value)
    ? value.map((item) => text(item, 120)).filter(Boolean).slice(0, 30)
    : [];

// Check and clean one entry that came from the admin form.
export function normalizeEntry(input: unknown): Omit<Entry, 'id'> {
  if (!input || typeof input !== 'object') throw new Error('No entry was sent.');
  const body = input as Record<string, unknown>;

  const title = text(body.title, 140);
  if (!title) throw new Error('A title is required.');

  const type = body.type === 'tool' ? 'tool' : 'feature';
  const section: EntrySection =
    body.section === 'tools' || body.section === 'play-area' || body.section === 'projects'
      ? (body.section as EntrySection)
      : type === 'tool'
        ? 'tools'
        : 'projects';

  const yearValue = Number(body.year);
  const year = Number.isFinite(yearValue) && yearValue > 1900 && yearValue < 2200 ? Math.floor(yearValue) : null;

  const iconName = text(body.iconName, 40) || 'Package';

  const shots = list(body.shots).filter((shot) => shot.startsWith('/'));
  const coverText = text(body.cover, 400);

  return {
    title,
    description: text(body.description, 1200),
    tagline: text(body.tagline, 200),
    moreInfo: text(body.moreInfo, 6000),
    tags: list(body.tags),
    kind: text(body.kind, 60),
    room: text(body.room, 60),
    year,
    repoUrl: text(body.repoUrl, 400),
    liveUrl: text(body.liveUrl, 400),
    type,
    section: type === 'tool' ? 'tools' : section === 'tools' ? 'projects' : section,
    iconName: iconName in PROJECT_ICONS ? iconName : 'Package',
    shots,
    cover: shots.includes(coverText) ? coverText : '',
    coverNote: text(body.coverNote, 300),
    checkedOn: text(body.checkedOn, 40),
  };
}

// A short id that is not already used by another entry.
export function uniqueId(entries: Entry[], title: string): string {
  const base = projectSlug(title) || 'entry';
  let id = base;
  let next = 2;
  while (entries.some((entry) => entry.id === id)) {
    id = `${base}-${next}`;
    next += 1;
  }
  return id;
}
