'use client';
import { useCMS } from '@/context/landingContentContext';

export function CmsPrivacy() {
  const title = useCMS('privacy', 'title', {
    en: 'Privacy Policy',
    sv: 'Integritetspolicy',
  });
  const updated = useCMS('privacy', 'updated', {
    en: 'Last updated: January 01, 2025',
    sv: 'Senast uppdaterad: 1 januari 2025',
  });
  const content = useCMS('privacy', 'content', {
    en: 'This Privacy Policy describes Our policies and procedures on the collection, use and disclosure of Your information when You use the Service.',
    sv: 'Denna integritetspolicy beskriver våra riktlinjer och rutiner för insamling, användning och utlämning av er information när ni använder tjänsten.',
  });

  return (
    <section className="mx-auto max-w-4xl px-4 py-16 md:py-28 lg:py-32">
      <article className="prose prose-lg dark:prose-invert">
        <h1>{title}</h1>
        <p className="text-sm text-muted-foreground">{updated}</p>
        {content.split('\n\n').map((para, i) => (
          <p key={i}>{para}</p>
        ))}
      </article>
    </section>
  );
}
