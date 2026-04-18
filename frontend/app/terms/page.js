import Navbar from '@/components/landing-layout/navbar';
import { Footer } from '@/components/landing-layout/footer';

export const metadata = {
  title: 'Terms and Conditions',
};

export default function TermsPage() {
  return (
    <div className="landing-page">
      <Navbar />
      <section className="mx-auto max-w-4xl px-4 py-16 md:py-28 lg:py-32">
        <article className="prose prose-lg dark:prose-invert">
          <h1>Terms and Conditions</h1>
          <p>Last updated: January 01, 2025</p>
          <p>
            Please read these terms and conditions carefully before using our service.
          </p>

          <h2>Interpretation and Definitions</h2>
          <h3>Interpretation</h3>
          <p>
            The words of which the initial letter is capitalized have meanings defined
            under the following conditions. The following definitions shall have the same
            meaning regardless of whether they appear in singular or in plural.
          </p>

          <h3>Definitions</h3>
          <p>For the purposes of these Terms and Conditions:</p>
          <ul>
            <li>
              <strong>Company</strong> (referred to as either &quot;the Company&quot;,
              &quot;We&quot;, &quot;Us&quot; or &quot;Our&quot; in this Agreement) refers
              to Lomex.
            </li>
            <li>
              <strong>Service</strong> refers to the Website.
            </li>
            <li>
              <strong>Website</strong> refers to Lomex, accessible from our domain.
            </li>
            <li>
              <strong>You</strong> means the individual accessing or using the Service,
              or the company, or other legal entity on behalf of which such individual is
              accessing or using the Service.
            </li>
          </ul>

          <h2>Acknowledgment</h2>
          <p>
            These are the Terms and Conditions governing the use of this Service and the
            agreement that operates between You and the Company. By accessing or using
            our Service you agree to be bound by these Terms and Conditions.
          </p>

          <h2>Contact Us</h2>
          <p>
            If you have any questions about these Terms and Conditions, you can contact
            us by visiting the <a href="/contact">Contact</a> page on our website.
          </p>
        </article>
      </section>
      <Footer />
    </div>
  );
}
