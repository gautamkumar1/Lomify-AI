import { LandingContentProvider } from '@/context/landingContentContext';
import Navbar from '@/components/landing-layout/navbar';
import { Footer } from '@/components/landing-layout/footer';
import About from '@/components/landing-section/about';

export const metadata = {
  title: 'About Us',
};

export default function AboutPage() {
  return (
    <LandingContentProvider>
      <div className="landing-page">
        <Navbar />
        <About />
        <Footer />
      </div>
    </LandingContentProvider>
  );
}
