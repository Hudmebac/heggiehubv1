import { Header } from '@/components/header';
import { HeroSection } from '@/components/hero-section';
import { OfficeBlueprint } from '@/components/office-blueprint';
import { ProjectShelf } from '@/components/project-shelf';
import { BioSection } from '@/components/bio-section';
import { Footer } from '@/components/footer';
import { getEntries } from '@/lib/project-store';
import { seedEntries, toProject } from '@/lib/entries';
import type { Project } from '@/types/project';

// The list can change from the admin page, so read it on every request.
export const dynamic = 'force-dynamic';

export default async function Home() {
  let projects: Project[];

  try {
    const entries = await getEntries();
    projects = entries.map(toProject);
  } catch {
    // A bad entry or an unreachable store must not stop the home page.
    projects = seedEntries().map(toProject);
  }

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
