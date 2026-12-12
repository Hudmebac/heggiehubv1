import type { Project } from '@/types/project';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ExternalLink, Github, Info, Package } from 'lucide-react';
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

  return (
    <article className="group flex h-full flex-col rounded-lg border border-border bg-card p-5 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-accent hover:shadow-lg">
      <div className="flex items-start gap-3">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-lg bg-accent/15 text-foreground">
          <ProjectIcon className="h-5 w-5" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <h3 className="truncate text-lg font-semibold normal-case tracking-normal">{project.title}</h3>
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-2">
            <Badge variant="outline" className="text-[11px] font-medium">{kind}</Badge>
            {project.year && (
              <span className="text-xs text-muted-foreground">{project.year}</span>
            )}
          </div>
        </div>
      </div>

      <p className="mt-4 flex-grow text-sm leading-relaxed text-muted-foreground">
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
            <DialogContent className="sm:max-w-[425px] md:max-w-[600px]">
              <DialogHeader>

                <DialogTitle className="normal-case tracking-normal">{project.title}</DialogTitle>
                <DialogDescription>
                  {project.tagline || `More about ${project.title}.`}
                </DialogDescription>
              </DialogHeader>
              <ScrollArea className="max-h-[60vh] pr-3">
                <div className="space-y-3 text-sm leading-relaxed text-muted-foreground">
                  {project.moreInfo.split('\n').filter(Boolean).map((paragraph, index) => (
                    <p key={index}>{paragraph}</p>
                  ))}
                </div>
              </ScrollArea>
              <div className="mt-4 flex flex-wrap justify-end gap-2">
                {project.liveUrl && (
                  <Button asChild variant="default" className="bg-accent text-accent-foreground hover:bg-accent/90">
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
    </article>
  );
}
