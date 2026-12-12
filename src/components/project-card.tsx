import type { Project } from '@/types/project';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ExternalLink, Github, Images, Info, Package } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogClose,
} from '@/components/ui/dialog';
import { ScrollArea } from '@/components/ui/scroll-area';
import { ProjectGallery } from './project-gallery';

interface ProjectCardProps {
  project: Project;
}

const MAX_TAGS = 4;

export function ProjectCard({ project }: ProjectCardProps) {
  const ProjectIcon = project.icon || Package;
  const visibleTags = project.tags.slice(0, MAX_TAGS);
  const extraTags = project.tags.length - visibleTags.length;
  const kindFromTags = ['Game', 'Web App', 'Web Page', 'Research', 'Books'].find((tag) =>
    project.tags.includes(tag)
  );
  const kind = project.kind || (project.type === 'tool' ? 'Tool' : kindFromTags || 'Project');
  const openLabel = project.type === 'tool' ? 'Open tool' : 'Open';
  const shots = project.shots ?? [];
  const cover = shots[0];

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-lg border border-border bg-card shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-accent hover:shadow-lg">
      {cover ? (
        <div className="relative aspect-[16/10] overflow-hidden border-b bg-muted">
          <img
            src={cover}
            alt={`Screenshot of ${project.title}`}
            width={1280}
            height={800}
            loading="lazy"
            className="h-full w-full object-cover object-top transition-transform duration-500 group-hover:scale-[1.03]"
          />
          {shots.length > 1 && (
            <span className="absolute right-2 top-2 inline-flex items-center gap-1 rounded-full bg-background/90 px-2 py-0.5 text-[11px] font-medium text-foreground shadow">
              <Images className="h-3 w-3" />
              {shots.length}
            </span>
          )}
        </div>
      ) : null}

      <div className="flex flex-grow flex-col p-5">
        <div className="flex items-start gap-3">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-md bg-accent/15">
            <ProjectIcon className="h-4 w-4" />
          </span>
          <div className="min-w-0 flex-1">
            <h3 className="truncate text-lg font-semibold normal-case tracking-normal">{project.title}</h3>
            <div className="mt-1 flex flex-wrap items-center gap-2">
              <Badge variant="outline" className="text-[11px] font-medium">{kind}</Badge>
              {project.year && <span className="text-xs text-muted-foreground">{project.year}</span>}
            </div>
          </div>
        </div>

        <p className="mt-3 flex-grow text-sm leading-relaxed text-muted-foreground">
          {project.tagline || project.description}
        </p>

        {visibleTags.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-1.5">
            {visibleTags.map((tag) => (
              <span key={tag} className="rounded-full bg-muted px-2 py-0.5 text-[11px] text-muted-foreground">
                {tag}
              </span>
            ))}
            {extraTags > 0 && (
              <span
                className="rounded-full bg-muted px-2 py-0.5 text-[11px] text-muted-foreground"
                title={project.tags.slice(MAX_TAGS).join(', ')}
              >
                +{extraTags}
              </span>
            )}
          </div>
        )}

        <div className="mt-5 flex items-center justify-end gap-2">
          {project.moreInfo && (
            <Dialog>
              <DialogTrigger asChild>
                <Button variant="outline" size="sm">
                  <Info className="mr-1.5 h-4 w-4" />
                  More info
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-[425px] md:max-w-[640px]">
                <DialogHeader>
                  <DialogTitle className="normal-case tracking-normal">{project.title}</DialogTitle>
                  <DialogDescription>{project.tagline || `More about ${project.title}.`}</DialogDescription>
                </DialogHeader>
                {shots.length > 0 && <ProjectGallery title={project.title} shots={shots} />}
                <ScrollArea className="max-h-[36vh] pr-3">
                  <div className="space-y-3 text-sm leading-relaxed text-muted-foreground">
                    {project.moreInfo
                      .split('\n')
                      .filter(Boolean)
                      .map((paragraph, index) => (
                        <p key={index}>{paragraph}</p>
                      ))}
                  </div>
                </ScrollArea>
                <div className="mt-2 flex flex-wrap justify-end gap-2">
                  {project.liveUrl && (
                    <Button asChild className="bg-accent text-accent-foreground hover:bg-accent/90">
                      <a href={project.liveUrl} target="_blank" rel="noopener noreferrer">
                        {openLabel}
                        <ExternalLink className="ml-1.5 h-4 w-4" />
                      </a>
                    </Button>
                  )}
                  <DialogClose asChild>
                    <Button type="button" variant="secondary">Close</Button>
                  </DialogClose>
                </div>
              </DialogContent>
            </Dialog>
          )}

          {project.repoUrl && (
            <Button variant="outline" size="sm" asChild>
              <a href={project.repoUrl} target="_blank" rel="noopener noreferrer">
                <Github className="mr-1.5 h-4 w-4" />
                Code
              </a>
            </Button>
          )}

          {project.liveUrl && (
            <Button size="sm" asChild className="bg-accent text-accent-foreground hover:bg-accent/90">
              <a href={project.liveUrl} target="_blank" rel="noopener noreferrer">
                {openLabel}
                <ExternalLink className="ml-1.5 h-4 w-4" />
              </a>
            </Button>
          )}
        </div>
      </div>
    </article>
  );
}
