import { LandingContentProvider } from '@/context/landingContentContext';
import Navbar from '@/components/landing-layout/navbar';
import { Footer } from '@/components/landing-layout/footer';
import { CmsPrivacy } from '@/components/landing-section/cms-privacy';

export const metadata = {
  title: 'Privacy Policy',
};

export default function PrivacyPage() {
  return (
    <LandingContentProvider>
      <div className="landing-page">
        <Navbar />
        <CmsPrivacy />
        <Footer />
      </div>
    </LandingContentProvider>
  );
}
