import Navbar from '@/components/landing-layout/navbar';
import { Footer } from '@/components/landing-layout/footer';

export const metadata = {
  title: 'Privacy Policy',
};

export default function PrivacyPage() {
  return (
    <div className="landing-page">
      <Navbar />
      <section className="mx-auto max-w-4xl px-4 py-16 md:py-28 lg:py-32">
        <article className="prose prose-lg dark:prose-invert">
          <h1>Privacy Policy</h1>
          <p>Last updated: January 01, 2025</p>
          <p>
            This Privacy Policy describes Our policies and procedures on the collection,
            use and disclosure of Your information when You use the Service and tells You
            about Your privacy rights and how the law protects You.
          </p>
          <p>
            We use Your Personal data to provide and improve the Service. By using the
            Service, You agree to the collection and use of information in accordance
            with this Privacy Policy.
          </p>

          <h2>Interpretation and Definitions</h2>
          <h3>Interpretation</h3>
          <p>
            The words of which the initial letter is capitalized have meanings defined
            under the following conditions.
          </p>

          <h3>Definitions</h3>
          <p>For the purposes of this Privacy Policy:</p>
          <ul>
            <li>
              <strong>Company</strong> refers to Lomex.
            </li>
            <li>
              <strong>Personal Data</strong> is any information that relates to an
              identified or identifiable individual.
            </li>
            <li>
              <strong>Service</strong> refers to the Website.
            </li>
            <li>
              <strong>You</strong> means the individual accessing or using the Service.
            </li>
          </ul>

          <h2>Collecting and Using Your Personal Data</h2>
          <h3>Types of Data Collected</h3>
          <p>
            While using Our Service, We may ask You to provide Us with certain personally
            identifiable information that can be used to contact or identify You.
          </p>

          <h2>Contact Us</h2>
          <p>
            If you have any questions about this Privacy Policy, you can contact us by
            visiting the <a href="/contact">Contact</a> page on our website.
          </p>
        </article>
      </section>
      <Footer />
    </div>
  );
}
