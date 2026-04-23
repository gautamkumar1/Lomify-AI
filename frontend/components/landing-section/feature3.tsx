'use client';
import Image from 'next/image';

import { CircleDot, Diamond, Blend, ChartNoAxesColumn } from 'lucide-react';

import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/landing-ui/tabs';
import { cn } from '@/lib/utils';
import { useCMS, useLandingLanguage } from '@/context/landingContentContext';

const TAB_ICONS = [CircleDot, Blend, Diamond, ChartNoAxesColumn];
const TAB_IMAGES = [
  { image: '/images/homepage/features-tabs/1.webp', className: 'md:[&_img]:translate-x-20 [&_img]:translate-x-5' },
  { image: '/images/homepage/features-tabs/2.webp', className: '' },
  { image: '/images/homepage/features-tabs/3.webp', className: '' },
  { image: '/images/homepage/features-tabs/4.webp', className: '' },
];

export const Feature3 = () => {
  const { lang } = useLandingLanguage();

  const headline = useCMS('feature3', 'headline', {
    en: 'Everything your team needs, in one platform',
    sv: 'Allt ert team behöver, i en plattform',
  });
  const description = useCMS('feature3', 'description', {
    en: 'Lomex AI brings together AI conversations, smart document handling, and persistent team memory into one powerful workspace — so your team can focus on outcomes, not tools.',
    sv: 'Lomex AI samlar AI-konversationer, smart dokumenthantering och bestående teamminne i en kraftfull arbetsyta — så att teamet kan fokusera på resultat, inte verktyg.',
  });

  const tab1Title = useCMS('feature3', 'tab1_title', {
    en: 'AI Conversations',
    sv: 'AI-konversationer',
  });
  const tab1Desc = useCMS('feature3', 'tab1_desc', {
    en: 'Chat with AI trained on your company data.',
    sv: 'Chatta med AI tränad på ert företags data.',
  });
  const tab1ContentTitle = useCMS('feature3', 'tab1_content_title', {
    en: 'An AI assistant that actually knows your business.',
    sv: 'En AI-assistent som verkligen känner ert företag.',
  });
  const tab1ContentDesc = useCMS('feature3', 'tab1_content_desc', {
    en: 'Ask questions, get answers, and automate workflows with an AI assistant trained on your company documents and data. No generic responses — only answers relevant to your organisation.',
    sv: 'Ställ frågor, få svar och automatisera arbetsflöden med en assistent tränad på era dokument och data. Inga generiska svar — bara svar som är relevanta för er organisation.',
  });

  const tab2Title = useCMS('feature3', 'tab2_title', {
    en: 'Smart Documents',
    sv: 'Smarta dokument',
  });
  const tab2Desc = useCMS('feature3', 'tab2_desc', {
    en: 'Upload and analyse documents in seconds.',
    sv: 'Ladda upp och analysera dokument på sekunder.',
  });
  const tab2ContentTitle = useCMS('feature3', 'tab2_content_title', {
    en: 'Turn any document into an interactive knowledge source.',
    sv: 'Gör vilket dokument som helst till en interaktiv kunskapskälla.',
  });
  const tab2ContentDesc = useCMS('feature3', 'tab2_content_desc', {
    en: 'Drag and drop PDFs, Word files, or spreadsheets — Lomex AI extracts key information, answers questions, and surfaces insights from your content instantly.',
    sv: 'Dra och släpp PDF-filer, Word-dokument eller kalkylark — Lomex AI plockar ut nyckelinformation, svarar på frågor och lyfter fram insikter direkt.',
  });

  const tab3Title = useCMS('feature3', 'tab3_title', {
    en: 'Team Memory',
    sv: 'Teaminternminne',
  });
  const tab3Desc = useCMS('feature3', 'tab3_desc', {
    en: 'AI that never forgets context.',
    sv: 'AI som aldrig glömmer sammanhanget.',
  });
  const tab3ContentTitle = useCMS('feature3', 'tab3_content_title', {
    en: 'Every interaction builds on the last.',
    sv: 'Varje interaktion bygger vidare på den förra.',
  });
  const tab3ContentDesc = useCMS('feature3', 'tab3_content_desc', {
    en: 'Lomex AI remembers decisions, preferences, and context across your whole team — so you never have to repeat yourself and every conversation picks up where it left off.',
    sv: 'Lomex AI minns beslut, preferenser och sammanhang i hela teamet — så att ni slipper upprepa er och varje konversation fortsätter där den slutade.',
  });

  const tab4Title = useCMS('feature3', 'tab4_title', {
    en: 'Voice & Audio',
    sv: 'Röst och ljud',
  });
  const tab4Desc = useCMS('feature3', 'tab4_desc', {
    en: 'From speech to structured notes automatically.',
    sv: 'Från tal till strukturerade anteckningar automatiskt.',
  });
  const tab4ContentTitle = useCMS('feature3', 'tab4_content_title', {
    en: 'Record, transcribe, and act — hands-free.',
    sv: 'Spela in, transkribera och agera — helt handsfree.',
  });
  const tab4ContentDesc = useCMS('feature3', 'tab4_content_desc', {
    en: 'Upload audio files or record directly in the app. Lomex AI transcribes, summarises, and turns speech into structured notes and action items automatically.',
    sv: 'Ladda upp ljudfiler eller spela in direkt i appen. Lomex AI transkriberar, sammanfattar och omvandlar tal till strukturerade anteckningar och åtgärdspunkter automatiskt.',
  });

  const FEATURES = [
    {
      title: tab1Title,
      description: tab1Desc,
      content: { title: tab1ContentTitle, description: tab1ContentDesc, ...TAB_IMAGES[0] },
      icon: TAB_ICONS[0],
    },
    {
      title: tab2Title,
      description: tab2Desc,
      content: { title: tab2ContentTitle, description: tab2ContentDesc, ...TAB_IMAGES[1] },
      icon: TAB_ICONS[1],
    },
    {
      title: tab3Title,
      description: tab3Desc,
      content: { title: tab3ContentTitle, description: tab3ContentDesc, ...TAB_IMAGES[2] },
      icon: TAB_ICONS[2],
    },
    {
      title: tab4Title,
      description: tab4Desc,
      content: { title: tab4ContentTitle, description: tab4ContentDesc, ...TAB_IMAGES[3] },
      icon: TAB_ICONS[3],
    },
  ];

  return (
    <section id="feature3" className="bg-mint-50 py-16 md:py-28 lg:py-32">
      <div className="container">
        <div className="flex flex-col gap-3 md:flex-row">
          <h2 className="flex-1 text-3xl font-semibold tracking-tight text-balance md:text-4xl lg:text-5xl">
            {headline}
          </h2>
          <p className="text-muted-foreground flex-1 text-lg font-medium md:max-w-md md:self-end">
            {description}
          </p>
        </div>

        <Tabs
          key={lang}
          defaultValue={tab1Title}
          orientation="vertical"
          className="mt-8 flex gap-4 max-lg:flex-col-reverse md:mt-12 lg:mt-20"
        >
          <TabsList className="flex h-auto justify-start overflow-x-auto rounded-xl bg-black/[0.03] p-1.5 lg:basis-1/4 lg:flex-col">
            {FEATURES.map((feature) => (
              <TabsTrigger
                key={feature.title}
                value={feature.title}
                className="w-full min-w-[200px] flex-1 justify-start rounded-lg px-4 py-3 text-start whitespace-normal text-gray-700 transition-colors duration-300 data-[state=active]:text-black data-[state=active]:shadow-xl lg:px-6 lg:py-4 dark:text-gray-300 dark:data-[state=active]:text-white"
              >
                <div>
                  <feature.icon className="size-7 md:size-8 lg:size-9" />
                  <h3 className="mt-3 font-semibold">{feature.title}</h3>
                  <p className="text-muted-foreground mt-1 text-sm">
                    {feature.description}
                  </p>
                </div>
              </TabsTrigger>
            ))}
          </TabsList>

          {FEATURES.map((feature) => (
            <TabsContent
              className={cn(
                'bg-background m-0 flex-1 overflow-hidden rounded-xl',
                feature.content.className,
              )}
              key={feature.title}
              value={feature.title}
            >
              <div className="max-w-2xl p-5 text-lg text-balance lg:p-7">
                <h4 className="inline font-semibold">
                  {feature.content.title}{' '}
                </h4>
                <span className="text-muted-foreground mt-2 font-medium text-pretty">
                  {feature.content.description}
                </span>
              </div>
              <div className="relative h-[420px] rounded-lg lg:h-[500px] lg:flex-1">
                <Image
                  src={feature.content.image}
                  alt={feature.title}
                  fill
                  className="object-cover object-left-top"
                />
              </div>
            </TabsContent>
          ))}
        </Tabs>
      </div>
    </section>
  );
};
