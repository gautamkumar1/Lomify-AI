import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '../landing-ui/accordion';

const leftQuestions = [
  {
    question: 'What is Lomex AI?',
    answer:
      'Lomex AI is an intelligent enterprise platform that brings together AI chat, document analysis, voice transcription, and team memory in one workspace. It helps teams work faster by automating routine tasks and surfacing the right information at the right time.',
  },
  {
    question: 'Who is Lomex AI built for?',
    answer:
      'Lomex AI is designed for teams and organisations that handle large volumes of information — consulting firms, legal teams, healthcare providers, and any business that wants to harness AI without complexity.',
  },
  {
    question: 'How does the AI learn about my business?',
    answer:
      'You can upload your company documents, manuals, and data directly into Lomex AI. The platform indexes your content so the AI can answer questions and assist your team based on your specific knowledge base.',
  },
  {
    question: 'Is there a free trial available?',
    answer:
      'Yes. We offer a trial period so you can explore the platform and see the value before committing. Click "Get started" to create your account and begin your trial immediately.',
  },
  {
    question: 'How do I get started?',
    answer:
      'Simply click "Get started" and create your account. Our onboarding guide walks you through connecting your documents, setting up your team, and running your first AI query in minutes.',
  },
];

const rightQuestions = [
  {
    question: 'What languages does Lomex AI support?',
    answer:
      'Lomex AI supports both Swedish and English, with more languages planned. The platform is designed with Nordic businesses in mind and is fully localised for Swedish users.',
  },
  {
    question: 'Can multiple team members use the platform?',
    answer:
      'Yes. Lomex AI is built for teams. You can invite colleagues, manage roles and permissions, and collaborate on shared documents and AI conversations within your workspace.',
  },
  {
    question: 'How secure is my data?',
    answer:
      'Security is a top priority. All data is encrypted in transit and at rest. We operate on secure, EU-based infrastructure and apply strict access controls to protect your information.',
  },
  {
    question: 'Does Lomex AI use my data to train shared AI models?',
    answer:
      'No. Your data is private to your organisation and is never used to train shared AI models. We maintain strict data isolation between all customers.',
  },
];

export const FAQ = () => {
  return (
    <section className={'pb-16 md:pb-28 lg:pb-32'}>
      <div className="container mx-auto lg:max-w-5xl">
        <h2 className="text-center text-2xl font-semibold tracking-tight lg:text-3xl">
          Frequently Asked Questions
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
