import Navbar from '@/components/landing-layout/navbar';
import { Footer } from '@/components/landing-layout/footer';
import { FAQPage } from '@/components/landing-section/faq-page';

export const metadata = {
  title: 'FAQ',
};

export default function FaqRoute() {
  return (
    <div className="landing-page">
      <Navbar />
      <FAQPage />
      <Footer />
    </div>
  );
}
