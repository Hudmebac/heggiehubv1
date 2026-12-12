'use client';

import { useEffect, useMemo, useState } from 'react';
import { Search, X } from 'lucide-react';
import type { Project } from '@/types/project';
import { ProjectCard } from './project-card';
import { ProjectDialog, type ProjectDialogMode } from './project-dialog';
import { projectSlug } from '@/lib/project-slug';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

type TabKey = 'projects' | 'play-area' | 'tools';

const tabs: { key: TabKey; label: string }[] = [
  { key: 'projects', label: 'Projects' },
  { key: 'play-area', label: 'Play area' },
  { key: 'tools', label: 'Tools' },
];

const tabFor = (project: Project): TabKey => {
  if (project.section) return project.section;
  return project.type === 'tool' ? 'tools' : 'projects';
};

const sortByTitle = (a: Project, b: Project) => a.title.localeCompare(b.title);

export function ProjectShelf({ projects }: { projects: Project[] }) {
  const [active, setActive] = useState<TabKey>('projects');
  const [query, setQuery] = useState('');
  const [dialog, setDialog] = useState<{ project: Project; mode: ProjectDialogMode } | null>(null);

  const lists = useMemo(
    () => ({
      projects: projects.filter((project) => tabFor(project) === 'projects').sort(sortByTitle),
      'play-area': projects.filter((project) => tabFor(project) === 'play-area').sort(sortByTitle),
      tools: projects.filter((project) => tabFor(project) === 'tools').sort(sortByTitle),
    }),
    [projects]
  );

  const counts = {
    projects: lists.projects.length,
    'play-area': lists['play-area'].length,
    tools: lists.tools.length,
  };

  const results = useMemo(() => {
    const list = lists[active];
    const needle = query.trim().toLowerCase();
    if (!needle) return list;

    return list.filter((project) =>
      [project.title, project.description, project.tagline, project.kind, ...project.tags]
        .filter(Boolean)
        .some((field) => field!.toLowerCase().includes(needle))
    );
  }, [active, query, lists]);

  // A room on the floor plan links to #project=<slug>. Open that card's dialog.
  useEffect(() => {
    const openFromHash = () => {
      const match = window.location.hash.match(/^#project=([^&]+)$/);
      if (!match) return;

      const slug = decodeURIComponent(match[1]);
      const project = projects.find((item) => (item.id ?? projectSlug(item.title)) === slug);
      if (!project) return;

      setQuery('');
      setActive(tabFor(project));
      setDialog({ project, mode: project.moreInfo ? 'info' : 'shots' });

      window.setTimeout(() => {
        document
          .getElementById(`project-${slug}`)
          ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 200);
    };

    openFromHash();
    window.addEventListener('hashchange', openFromHash);
    return () => window.removeEventListener('hashchange', openFromHash);
  }, [projects]);

  const activeLabel = tabs.find((tab) => tab.key === active)?.label || 'Projects';

  const clearFilters = () => {
    setQuery('');
    setActive('projects');
  };

  return (
    <section id="shelf" className="scroll-mt-20 section-padding">
      <div className="container mx-auto">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-3xl">The shelf</h2>
          <p className="mt-3 text-muted-foreground">
            {counts.projects + counts['play-area'] + counts.tools} entries on the shelf. Pick a tab,
            then search if you know what you want.
          </p>
        </div>

        <div className="mt-8 flex flex-col gap-4">
          <div
            role="tablist"
            aria-label="Shelf sections"
            className="flex flex-wrap justify-center gap-2"
          >
            {tabs.map((tab) => {
              const isActive = tab.key === active;
              return (
                <button
                  key={tab.key}
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setActive(tab.key)}
                  className={
                    'rounded-full border px-4 py-2 text-sm font-medium transition-colors ' +
                    (isActive
                      ? 'border-accent bg-accent text-accent-foreground'
                      : 'border-border bg-background text-muted-foreground hover:border-accent hover:text-foreground')
                  }
                >
                  {tab.label}
                  <span className="ml-1.5 opacity-70">{counts[tab.key]}</span>
                </button>
              );
            })}
          </div>

          <div className="relative mx-auto w-full max-w-md">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={`Search ${activeLabel.toLowerCase()}`}
              aria-label={`Search ${activeLabel}`}
              className="pl-9 pr-9"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Clear search"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          <p className="text-center text-sm text-muted-foreground" aria-live="polite">
            {results.length} {results.length === 1 ? 'result' : 'results'} in {activeLabel}
            {query ? ` for “${query}”` : ''}
          </p>
        </div>

        {results.length > 0 ? (
          <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {results.map((project) => (
              <ProjectCard
                key={project.id ?? project.title}
                project={project}
                onShowInfo={(item) => setDialog({ project: item, mode: 'info' })}
                onShowShots={(item) => setDialog({ project: item, mode: 'shots' })}
              />
            ))}
          </div>
        ) : (
          <div className="mt-10 text-center">
            <p className="text-muted-foreground">Nothing matches that search.</p>
            <Button variant="outline" className="mt-4" onClick={clearFilters}>
              Clear filters
            </Button>
          </div>
        )}

        <ProjectDialog
          project={dialog?.project ?? null}
          mode={dialog?.mode ?? 'info'}
          onClose={() => setDialog(null)}
        />
      </div>
    </section>
  );
}
