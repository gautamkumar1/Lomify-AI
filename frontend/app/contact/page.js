import { LandingContentProvider } from '@/context/landingContentContext';
import Navbar from '@/components/landing-layout/navbar';
import { Footer } from '@/components/landing-layout/footer';
import Contact from '@/components/landing-section/contact';

export const metadata = {
  title: 'Contact',
};

export default function ContactPage() {
  return (
    <LandingContentProvider>
      <div className="landing-page">
        <Navbar />
        <Contact />
        <Footer />
      </div>
    </LandingContentProvider>
  );
}
