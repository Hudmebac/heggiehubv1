import { Header } from '@/components/header';
import { HeroSection } from '@/components/hero-section';
import { OfficeBlueprint } from '@/components/office-blueprint';
import { ProjectShelf } from '@/components/project-shelf';
import { BioSection } from '@/components/bio-section';
import { Footer } from '@/components/footer';
import { PROJECT_ICONS, type ProjectIconName } from '@/components/project-icons';
import { allTheProjects, playAreaFeatures } from '@/data/projects';
import { projectSlug } from '@/lib/project-slug';
import type { Project } from '@/types/project';

const PLAY_AREA = new Set(playAreaFeatures.map((project) => project.title));

// Find the stored name of an icon component, so the icon can pass to the client.
function iconNameFor(icon: Project['icon']): ProjectIconName {
  if (icon) {
    for (const [name, component] of Object.entries(PROJECT_ICONS)) {
      if (component === icon) return name as ProjectIconName;
    }
  }
  return 'Package';
}

// The content lives in the code, so the list is fixed for each build.
const projects: Project[] = allTheProjects.map((project) => {
  const { icon, ...rest } = project;
  return {
    ...rest,
    id: projectSlug(project.title),
    iconName: iconNameFor(icon),
    section:
      project.type === 'tool' ? 'tools' : PLAY_AREA.has(project.title) ? 'play-area' : 'projects',
  };
});

export default function Home() {
  return (
    <div className="flex flex-col min-h-screen">
      <Header />
      <main id="main" className="flex-grow">
        <HeroSection projects={projects} />
        <OfficeBlueprint projects={projects} />
        <ProjectShelf projects={projects} />
        <BioSection />
      </main>
      <Footer />
    </div>
  );
}
