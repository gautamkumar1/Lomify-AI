import Navbar from '@/components/landing-layout/navbar';
import { Footer } from '@/components/landing-layout/footer';
import About from '@/components/landing-section/about';

export const metadata = {
  title: 'About Us',
};

export default function AboutPage() {
  return (
    <div className="landing-page">
      <Navbar />
      <About />
      <Footer />
    </div>
  );
}
