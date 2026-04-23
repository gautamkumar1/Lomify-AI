import { LandingContentProvider } from '@/context/landingContentContext';
import Navbar from '@/components/landing-layout/navbar';
import { Footer } from '@/components/landing-layout/footer';
import Pricing from '@/components/landing-section/pricing';

export const metadata = {
  title: 'Pricing',
};

export default function PricingPage() {
  return (
    <LandingContentProvider>
      <div className="landing-page">
        <Navbar />
        <Pricing />
        <Footer />
      </div>
    </LandingContentProvider>
  );
}
