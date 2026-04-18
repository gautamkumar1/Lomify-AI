'use client';
import { useCMS } from '@/context/landingContentContext';

export function CmsTerms() {
  const title = useCMS('terms', 'title', 'en', 'Terms and Conditions');
  const updated = useCMS('terms', 'updated', 'en', 'Last updated: January 01, 2025');
  const content = useCMS('terms', 'content', 'en', 'Please read these terms and conditions carefully before using our service.');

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
