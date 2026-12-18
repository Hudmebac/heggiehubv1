'use client';

import { useEffect, useRef, useState } from 'react';
import { ExternalLink, Info, Play } from 'lucide-react';
import { iconByName } from '@/components/project-icons';
import { Button } from '@/components/ui/button';
import { projectSlug } from '@/lib/project-slug';
import type { Project } from '@/types/project';

// Five builds with enough screenshots for a short loop.
const DEMO_TITLES = [
  'Down, Down, Down',
  'Helios Energy Intelligence',
  'Emberglow',
  'HEGGIE:Space Game',
  'Air Fry Tool',
];

function DemoCard({ project }: { project: Project }) {
  const shots = project.shots?.length ? project.shots : project.imageUrl ? [project.imageUrl] : [];
  const [index, setIndex] = useState(0);
  const [visible, setVisible] = useState(true);
  const [paused, setPaused] = useState(false);
  const [reduceMotion, setReduceMotion] = useState<boolean | null>(null);
  const cardRef = useRef<HTMLElement | null>(null);

  const ProjectIcon = project.icon || iconByName(project.iconName);
  const kind = project.kind || (project.type === 'tool' ? 'Tool' : 'Project');
  const slug = project.id ?? projectSlug(project.title);
  const openLabel = project.type === 'tool' ? 'Open tool' : 'Open';

  useEffect(() => {
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReduceMotion(motion.matches);
    update();
    motion.addEventListener('change', update);
    return () => motion.removeEventListener('change', update);
  }, []);

  // Only move the loop while the card is on screen.
  useEffect(() => {
    const el = cardRef.current;
    if (!el || shots.length < 2) return;
    const observer = new IntersectionObserver(
      (entries) => setVisible(entries[0]?.isIntersecting ?? true),
      { threshold: 0.15 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [shots.length]);

  useEffect(() => {
    if (reduceMotion !== false || paused || !visible || shots.length < 2) return;
    // Each loop lasts about 8 seconds, whatever the number of shots.
    const step = Math.max(1600, 8000 / shots.length);
    const timer = window.setInterval(() => setIndex((i) => (i + 1) % shots.length), step);
    return () => window.clearInterval(timer);
  }, [reduceMotion, paused, visible, shots.length]);

  if (shots.length === 0) return null;

  return (
    <article
      ref={cardRef}
      className="group flex flex-col overflow-hidden rounded-lg border border-border bg-card shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-accent hover:shadow-lg"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={() => setPaused(false)}
    >
      {project.liveUrl ? (
        <a
          href={project.liveUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Open ${project.title}${shots.length > 1 ? `, ${shots.length} screenshots` : ''}`}
          className="relative block aspect-[16/10] w-full overflow-hidden border-b bg-muted"
        >
          {shots.map((shot, i) => (
            <img
              key={shot}
              src={shot}
              alt={`${project.title}, view ${i + 1} of ${shots.length}`}
              width={1280}
              height={800}
              loading="lazy"
              className="absolute inset-0 h-full w-full object-cover object-top"
              style={{
                opacity: i === index ? 1 : 0,
                transform: i === index ? 'scale(1.04)' : 'scale(1)',
                transition:
                  i === index && reduceMotion !== true
                    ? 'opacity 700ms ease, transform 4.5s linear'
                    : 'opacity 700ms ease, transform 0s',
              }}
            />
          ))}
          <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-full bg-background/90 px-2 py-0.5 text-[11px] font-medium text-foreground shadow">
            <Play className="h-3 w-3" />
            {shots.length > 1 && reduceMotion !== true ? 'Loop' : 'Preview'}
          </span>
          {shots.length > 1 ? (
            <span
              className="absolute bottom-2 left-1/2 flex -translate-x-1/2 items-center gap-1 rounded-full bg-background/80 px-2 py-1 shadow"
              aria-hidden="true"
            >
              {shots.map((shot, i) => (
                <span
                  key={shot}
                  className={
                    'h-1.5 rounded-full transition-all ' +
                    (i === index ? 'w-4 bg-accent' : 'w-1.5 bg-muted-foreground/40')
                  }
                />
              ))}
            </span>
          ) : null}
        </a>
      ) : (
        <div className="relative block aspect-[16/10] w-full overflow-hidden border-b bg-gradient-to-br from-secondary/50 via-muted to-background">
          {shots.map((shot, i) => (
            <img
              key={shot}
              src={shot}
              alt={`${project.title}, view ${i + 1} of ${shots.length}`}
              width={1280}
              height={800}
              loading="lazy"
              className="absolute inset-0 h-full w-full object-cover object-top"
              style={{ opacity: i === index ? 1 : 0, transition: 'opacity 700ms ease' }}
            />
          ))}
        </div>
      )}

      <div className="flex flex-grow flex-col p-5">
        <div className="flex items-start gap-3">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-md bg-accent/15">
            <ProjectIcon className="h-4 w-4" />
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full border px-2 py-0.5 text-[11px] font-medium">{kind}</span>
              {project.year ? (
                <span className="text-xs text-muted-foreground">{project.year}</span>
              ) : null}
            </div>
            <h3 className="mt-1.5 text-lg font-semibold normal-case tracking-normal">
              {project.title}
            </h3>
          </div>
        </div>

        <p className="mt-3 flex-grow text-sm leading-relaxed text-muted-foreground">
          {project.tagline || project.description}
        </p>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          {project.liveUrl ? (
            <Button size="sm" asChild className="bg-accent text-accent-foreground hover:bg-accent/90">
              <a href={project.liveUrl} target="_blank" rel="noopener noreferrer">
                {openLabel}
                <ExternalLink className="ml-1.5 h-4 w-4" />
              </a>
            </Button>
          ) : null}
          <Button size="sm" variant="outline" asChild>
            <a href={`#project=${encodeURIComponent(slug)}`}>
              <Info className="mr-1.5 h-4 w-4" />
              More info
            </a>
          </Button>
        </div>
      </div>
    </article>
  );
}

// Five builds in short silent loops. Each loop steps through real screenshots.
export function DemoShowcase({ projects }: { projects: Project[] }) {
  const demos = DEMO_TITLES.map((title) =>
    projects.find((project) => project.title === title)
  ).filter((project): project is Project => Boolean(project));

  if (demos.length === 0) return null;

  return (
    <section id="demos" className="scroll-mt-20 border-b bg-muted/20 section-padding">
      <div className="container mx-auto">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-3xl">Short demos</h2>
          <p className="mt-3 text-muted-foreground">
            Five builds in short silent loops. Each loop steps through real screenshots. Hover over a
            card to hold it still.
          </p>
        </div>

        <div className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {demos.map((project) => (
            <DemoCard key={project.title} project={project} />
          ))}
        </div>
      </div>
    </section>
  );
}
