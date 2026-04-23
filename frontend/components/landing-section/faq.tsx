'use client';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '../landing-ui/accordion';
import { useCMS } from '@/context/landingContentContext';

export const FAQ = () => {
  const headline = useCMS('faq_widget', 'headline', {
    en: 'Frequently Asked Questions',
    sv: 'Vanliga frågor',
  });

  const q1 = useCMS('faq_widget', 'q1', {
    en: 'What is Lomex AI?',
    sv: 'Vad är Lomex AI?',
  });
  const a1 = useCMS('faq_widget', 'a1', {
    en: 'Lomex AI is an intelligent enterprise platform that brings together AI chat, document analysis, voice transcription, and team memory in one workspace.',
    sv: 'Lomex AI är en intelligent företagsplattform som samlar AI-chatt, dokumentanalys, rösttranskription och teamminne i en arbetsyta.',
  });
  const q2 = useCMS('faq_widget', 'q2', {
    en: 'Who is Lomex AI built for?',
    sv: 'Vem är Lomex AI byggt för?',
  });
  const a2 = useCMS('faq_widget', 'a2', {
    en: 'Lomex AI is designed for teams and organisations that handle large volumes of information.',
    sv: 'Lomex AI är byggt för team och organisationer som hanterar stora informationsmängder.',
  });
  const q3 = useCMS('faq_widget', 'q3', {
    en: 'How does the AI learn about my business?',
    sv: 'Hur lär sig AI:n om vårt företag?',
  });
  const a3 = useCMS('faq_widget', 'a3', {
    en: 'You can upload your company documents, manuals, and data directly into Lomex AI.',
    sv: 'Ni kan ladda upp företagets dokument, manualer och data direkt i Lomex AI.',
  });
  const q4 = useCMS('faq_widget', 'q4', {
    en: 'Is there a free trial available?',
    sv: 'Finns det en kostnadsfri provperiod?',
  });
  const a4 = useCMS('faq_widget', 'a4', {
    en: 'Yes. We offer a trial period so you can explore the platform and see the value before committing.',
    sv: 'Ja. Vi erbjuder en provperiod så att ni kan utforska plattformen och se värdet innan ni bestämmer er.',
  });
  const q5 = useCMS('faq_widget', 'q5', {
    en: 'How do I get started?',
    sv: 'Hur kommer jag igång?',
  });
  const a5 = useCMS('faq_widget', 'a5', {
    en: 'Simply click Get started and create your account.',
    sv: 'Klicka på Kom igång och skapa ert konto.',
  });
  const q6 = useCMS('faq_widget', 'q6', {
    en: 'What languages does Lomex AI support?',
    sv: 'Vilka språk stöder Lomex AI?',
  });
  const a6 = useCMS('faq_widget', 'a6', {
    en: 'Lomex AI supports both Swedish and English, with more languages planned.',
    sv: 'Lomex AI finns på svenska och engelska, och fler språk planeras.',
  });
  const q7 = useCMS('faq_widget', 'q7', {
    en: 'Can multiple team members use the platform?',
    sv: 'Kan flera teammedlemmar använda plattformen?',
  });
  const a7 = useCMS('faq_widget', 'a7', {
    en: 'Yes. Lomex AI is built for teams. You can invite colleagues and manage roles and permissions.',
    sv: 'Ja. Lomex AI är byggt för team. Ni kan bjuda in kollegor och hantera roller och behörigheter.',
  });
  const q8 = useCMS('faq_widget', 'q8', {
    en: 'How secure is my data?',
    sv: 'Hur säkra är mina data?',
  });
  const a8 = useCMS('faq_widget', 'a8', {
    en: 'Security is a top priority. All data is encrypted in transit and at rest.',
    sv: 'Säkerhet är högsta prioritet. All data krypteras vid överföring och i vila.',
  });
  const q9 = useCMS('faq_widget', 'q9', {
    en: 'Does Lomex AI use my data to train shared AI models?',
    sv: 'Använder Lomex AI mina data för att träna delade AI-modeller?',
  });
  const a9 = useCMS('faq_widget', 'a9', {
    en: 'No. Your data is private to your organisation and is never used to train shared AI models.',
    sv: 'Nej. Era data tillhör er organisation och används aldrig för att träna delade AI-modeller.',
  });

  const leftQuestions = [
    { question: q1, answer: a1 },
    { question: q2, answer: a2 },
    { question: q3, answer: a3 },
    { question: q4, answer: a4 },
    { question: q5, answer: a5 },
  ];

  const rightQuestions = [
    { question: q6, answer: a6 },
    { question: q7, answer: a7 },
    { question: q8, answer: a8 },
    { question: q9, answer: a9 },
  ];

  return (
    <section className={'pb-16 md:pb-28 lg:pb-32'}>
      <div className="container mx-auto lg:max-w-5xl">
        <h2 className="text-center text-2xl font-semibold tracking-tight lg:text-3xl">
          {headline}
        </h2>

        <div className="mt-6 grid gap-x-12 md:mt-10 md:grid-cols-2 lg:mt-14">
          <Accordion
            type="single"
            collapsible
            className="text-muted-foreground border-t"
          >
            {leftQuestions.map((item, i) => (
              <AccordionItem key={i} value={`left-${i}`}>
                <AccordionTrigger>{item.question}</AccordionTrigger>
                <AccordionContent className="text-foreground">
                  {item.answer}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>

          <Accordion
            collapsible
            type="single"
            className="text-muted-foreground md:border-t"
          >
            {rightQuestions.map((item, i) => (
              <AccordionItem key={i} value={`right-${i}`}>
                <AccordionTrigger>{item.question}</AccordionTrigger>
                <AccordionContent className="text-foreground">
                  {item.answer}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>
      </div>
    </section>
  );
};
