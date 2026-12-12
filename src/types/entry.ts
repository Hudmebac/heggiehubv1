// A plain, serialisable project entry. This is what the database holds and what
// the admin form sends. No React components and no functions.

export type EntrySection = 'projects' | 'play-area' | 'tools';

export interface Entry {
  id: string;
  title: string;
  description: string;
  tagline: string;
  moreInfo: string;
  tags: string[];
  kind: string;
  room: string;
  year: number | null;
  repoUrl: string;
  liveUrl: string;
  type: 'feature' | 'tool';
  section: EntrySection;
  iconName: string;
  shots: string[];
  cover: string; // The screenshot shown on the card. Empty means the first shot.
  coverNote: string;
  checkedOn: string;
}
