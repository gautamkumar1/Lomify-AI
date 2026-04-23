'use client';
import { Bug, Bell, Sparkles } from 'lucide-react';
import { useCMS } from '@/context/landingContentContext';

export const Feature1 = () => {
  const headline = useCMS('feature1', 'headline', {
    en: 'Built for teams that want to work smarter',
    sv: 'Byggt för team som vill arbeta smartare',
  });
  const description = useCMS('feature1', 'description', {
    en: 'Lomex AI combines intelligent automation with seamless collaboration tools — so your team spends less time on repetitive work and more time creating real value.',
    sv: 'Lomex AI kombinerar intelligent automation med smidiga samarbetsverktyg — så att teamet lägger mindre tid på repetitivt arbete och mer på värdeskapande.',
  });
  const stat1Value = useCMS('feature1', 'stat1_value', { en: '3x', sv: '3x' });
  const stat1Label = useCMS('feature1', 'stat1_label', {
    en: 'Faster task completion',
    sv: 'Snabbare uppgiftsgenomförande',
  });
  const stat2Value = useCMS('feature1', 'stat2_value', { en: '85%', sv: '85%' });
  const stat2Label = useCMS('feature1', 'stat2_label', {
    en: 'Time saved on routine work',
    sv: 'Tid sparad på rutinarbete',
  });
  const stat3Value = useCMS('feature1', 'stat3_value', { en: '24/7', sv: '24/7' });
  const stat3Label = useCMS('feature1', 'stat3_label', {
    en: 'AI always available',
    sv: 'AI alltid tillgänglig',
  });
  const footnote = useCMS('feature1', 'footnote', {
    en: '*based on average feedback across all active teams',
    sv: '*baserat på genomsnittlig återkoppling från aktiva team',
  });

  const ITEMS = [
    { value: stat1Value, label: stat1Label, icon: Sparkles },
    { value: stat2Value, label: stat2Label, icon: Bug },
    { value: stat3Value, label: stat3Label, icon: Bell },
  ];

  return (
    <section id="feature1" className="py-16 md:py-28 lg:py-32">
      <div className="container">
        <div className="flex flex-col gap-3 md:flex-row">
          <h2 className="flex-1 text-3xl leading-tight font-semibold tracking-tight text-balance md:text-4xl lg:text-5xl">
            {headline}
          </h2>
          <p className="text-muted-foreground flex-1 text-lg font-medium md:max-w-md md:self-end">
            {description}
          </p>
        </div>

        <div className="mt-8 grid gap-5 sm:grid-cols-2 md:mt-12 lg:mt-20 lg:grid-cols-3">
          {ITEMS.map((metric, i) => (
            <div
              key={i}
              className="from-muted to-mint relative flex [aspect-ratio:3.5/2.6] flex-col justify-between overflow-hidden rounded-[24px] bg-linear-to-b md:[aspect-ratio:3.8/4]"
            >
              <div className="p-8 pb-2">
                <metric.icon className="fill-primary size-10" />
              </div>
              <div className="p-6">
                <div className="text-6xl font-semibold tracking-tight">
                  {metric.value}
                </div>
                <div className="text-xl font-semibold tracking-tight">
                  {metric.label}
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="text-muted-foreground mt-6 text-end text-sm">
          {footnote}
        </div>
      </div>
    </section>
  );
};
