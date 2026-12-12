import { Header } from '@/components/header';
import { HeroSection } from '@/components/hero-section';
import { OfficeBlueprint } from '@/components/office-blueprint';
import { ProjectShelf } from '@/components/project-shelf';
import { Footer } from '@/components/footer';
import { getEntries } from '@/lib/project-store';
import { toProject } from '@/lib/entries';

// The list can change from the admin page, so read it on every request.
export const dynamic = 'force-dynamic';

export default async function Home() {
  const entries = await getEntries();
  const projects = entries.map(toProject);

  return (
    <div className="flex flex-col min-h-screen">
      <Header />
      <main id="main" className="flex-grow">
        <HeroSection projects={projects} />
        <OfficeBlueprint projects={projects} />
        <ProjectShelf projects={projects} />
      </main>
      <Footer />
    </div>
  );
}
