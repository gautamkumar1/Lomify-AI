import { LandingContentProvider } from '@/context/landingContentContext';
import Navbar from '@/components/landing-layout/navbar';
import { Footer } from '@/components/landing-layout/footer';
import { CmsTerms } from '@/components/landing-section/cms-terms';

export const metadata = {
  title: 'Terms and Conditions',
};

export default function TermsPage() {
  return (
    <LandingContentProvider>
      <div className="landing-page">
        <Navbar />
        <CmsTerms />
        <Footer />
      </div>
    </LandingContentProvider>
  );
}
