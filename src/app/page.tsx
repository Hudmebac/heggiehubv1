import { Header } from '@/components/header';
import { HeroSection } from '@/components/hero-section';
import { OfficeBlueprint } from '@/components/office-blueprint';
import { ProjectShelf } from '@/components/project-shelf';
import { GallerySection } from '@/components/gallery-section';
import { JukeboxSection } from '@/components/jukebox-section';
import { Footer } from '@/components/footer';

export default function Home() {
  return (
    <div className="flex flex-col min-h-screen">
      <Header />
      <main id="main" className="flex-grow">
        <HeroSection />
        <OfficeBlueprint />
        <ProjectShelf />
        <GallerySection />
        <JukeboxSection />
      </main>
      <Footer />
    </div>
  );
}
