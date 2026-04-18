import { LandingContentProvider } from '@/context/landingContentContext';
import Navbar from '@/components/landing-layout/navbar';
import { Footer } from '@/components/landing-layout/footer';
import Hero from '@/components/landing-section/hero';
import { Feature1 } from '@/components/landing-section/feature1';
import { Feature3 } from '@/components/landing-section/feature3';
import Testimonials from '@/components/landing-section/testimonials';
import { FAQ } from '@/components/landing-section/faq';

export default function Home() {
  return (
    <LandingContentProvider>
      <div className="landing-page">
        <Navbar />
        <div id="hero"><Hero /></div>
        <div id="feature1"><Feature1 /></div>
        <div id="feature3"><Feature3 /></div>
        <div id="testimonials"><Testimonials /></div>
        <div id="faq"><FAQ /></div>
        <Footer />
      </div>
    </LandingContentProvider>
  );
}
