'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '../landing-ui/accordion';
import { Button } from '../landing-ui/button';

import { cn } from '@/lib/utils';

type Category = 'Support' | 'Account' | 'Features' | 'Security' | 'Other';

interface FAQItem {
  question: string;
  answer: string;
  category: Category;
}

const faqItems: FAQItem[] = [
  {
    category: 'Support',
    question: 'Is there a free version?',
    answer:
      'Yes! Lomex AI offers a free trial so you can explore the platform before committing. The trial gives you access to core features — AI chat, document uploads, and team memory — for a set period.',
  },
  {
    category: 'Support',
    question: 'How does billing work?',
    answer:
      'After your trial, you can choose a plan that fits your team size and needs. We prefer to discuss pricing directly with you to find the right fit. Contact us and we will get back to you promptly.',
  },
  {
    category: 'Support',
    question: 'How do I get help if I have a problem?',
    answer:
      'Our support team is available by email and through the in-app chat. We aim to respond to all queries within one business day.',
  },
  {
    category: 'Account',
    question: 'How do I invite team members?',
    answer:
      'Go to Settings, then Team, and enter your colleagues email addresses. They will receive an invitation link to join your workspace immediately.',
  },
  {
    category: 'Account',
    question: 'Can I change my email or password?',
    answer:
      'Yes. Navigate to Settings then Account to update your email address, password, or other profile details at any time.',
  },
  {
    category: 'Account',
    question: 'What happens if I forget my password?',
    answer:
      'Click Forgot password on the login page and we will send a reset link to your registered email address within a few minutes.',
  },
  {
    category: 'Features',
    question: 'What AI models does Lomex AI use?',
    answer:
      'Lomex AI uses leading large language models to power its assistant features. The models are updated regularly as better versions become available, ensuring you always have access to the best AI.',
  },
  {
    category: 'Features',
    question: 'Can I upload my own documents?',
    answer:
      'Yes. You can upload PDFs, Word documents, spreadsheets, and other common file types. The AI will index them so you can ask questions and get answers directly from your own content.',
  },
  {
    category: 'Features',
    question: 'Does Lomex AI support voice and audio?',
    answer:
      'Yes. You can upload audio files or record directly in the app. Lomex AI transcribes the audio, produces a summary, and can extract action items automatically.',
  },
  {
    category: 'Security',
    question: 'How is my data protected?',
    answer:
      'All data is encrypted in transit using TLS and at rest using AES-256 encryption. Access is controlled by role-based permissions and we conduct regular security audits.',
  },
  {
    category: 'Security',
    question: 'Does Lomex AI use my data to train AI models?',
    answer:
      'No. Your data is private to your organisation and is never used to train shared AI models. We maintain strict data isolation between all customers.',
  },
  {
    category: 'Security',
    question: 'Where is my data stored?',
    answer:
      'Data is stored on secure, EU-based servers in compliance with GDPR requirements. We do not transfer your data outside the European Economic Area without your explicit consent.',
  },
  {
    category: 'Other',
    question: 'Is Lomex AI available in Swedish?',
    answer:
      'Yes. The platform is fully available in both Swedish and English. Language can be switched in your account settings at any time.',
  },
  {
    category: 'Other',
    question: 'Can I request new features?',
    answer:
      'Absolutely. We actively gather feedback from our users to shape the product roadmap. Use the feedback button in the app or contact us directly to share your ideas.',
  },
  {
    category: 'Other',
    question: 'What does the roadmap look like?',
    answer:
      'We are continuously developing Lomex AI. Upcoming features include deeper integrations with common business tools, advanced analytics, and expanded multilingual support. Stay tuned for updates.',
  },
];

const categories: Category[] = [
  'Support',
  'Account',
  'Features',
  'Security',
  'Other',
];

const TOP_PADDING = 300;

export const FAQPage = () => {
  const [activeCategory, setActiveCategory] = useState<Category>('Support');
  const observerRef = useRef<IntersectionObserver | null>(null);
  const isScrollingRef = useRef(false);
  const categoryRefs = useRef<Record<Category, HTMLDivElement | null>>({
    Support: null,
    Account: null,
    Features: null,
    Security: null,
    Other: null,
  });

  const setupObserver = useCallback(() => {
    observerRef.current?.disconnect();

    let debounceTimeout: NodeJS.Timeout;

    observerRef.current = new IntersectionObserver(
      (entries) => {
        if (isScrollingRef.current) return;

        if (debounceTimeout) {
          clearTimeout(debounceTimeout);
        }

        debounceTimeout = setTimeout(() => {
          const intersectingEntries = entries.filter(
            (entry) => entry.isIntersecting,
          );

          const entry = intersectingEntries.reduce(
            (closest, current) => {
              const rect = current.boundingClientRect;
              const distanceFromThreshold = Math.abs(rect.top - TOP_PADDING);
              const closestDistance = closest
                ? Math.abs(closest.boundingClientRect.top - TOP_PADDING)
                : Infinity;
              return distanceFromThreshold < closestDistance ? current : closest;
            },
            null as IntersectionObserverEntry | null,
          );

          if (entry) {
            const category = entry.target.getAttribute('data-category') as Category;
            if (category) {
              setActiveCategory(category);
            }
          }
        }, 150);
      },
      {
        root: null,
        rootMargin: `-${TOP_PADDING}px 0px -100% 0px`,
        threshold: [0, 0.25, 0.5, 0.75, 1],
      },
    );

    Object.entries(categoryRefs.current).forEach(([category, element]) => {
      if (element) {
        element.setAttribute('data-category', category);
        observerRef.current?.observe(element);
      }
    });

    return () => {
      if (debounceTimeout) clearTimeout(debounceTimeout);
    };
  }, []);

  useEffect(() => {
    const cleanup = setupObserver();
    return () => {
      cleanup();
      observerRef.current?.disconnect();
    };
  }, [setupObserver]);

  const handleCategoryClick = (category: Category) => {
    setActiveCategory(category);
    isScrollingRef.current = true;

    const element = document.getElementById(`faq-${category.toLowerCase()}`);
    if (element) {
      element.style.scrollMargin = `${TOP_PADDING}px`;
      element.scrollIntoView({ behavior: 'smooth', block: 'start' });
      setTimeout(() => {
        isScrollingRef.current = false;
      }, 1000);
    }
  };

  return (
    <section className="bg-sand-100 min-h-screen py-16 md:py-28 lg:py-32">
      <div className="container max-w-4xl">
        <div className="text-center">
          <h1 className="text-center text-4xl font-semibold tracking-tight sm:text-5xl">
            {"We've got answers"}
          </h1>
          <p className="text-muted-foreground mx-auto mt-4 max-w-xl text-center text-balance">
            Everything you need to know about Lomex AI. Can&apos;t find what
            you&apos;re looking for? Contact our support team.
          </p>
        </div>

        <div className="mt-8 grid max-w-5xl gap-8 md:mt-12 md:grid-cols-[200px_1fr] md:gap-12 lg:mt-16">
          <div className="sticky top-24 flex h-fit flex-col gap-4 max-md:hidden">
            {categories.map((category) => (
              <Button
                variant="ghost"
                key={category}
                onClick={() => handleCategoryClick(category)}
                className={`justify-start text-left text-xl transition-colors ${
                  activeCategory === category
                    ? 'font-semibold'
                    : 'font-normal hover:opacity-75'
                }`}
              >
                {category}
              </Button>
            ))}
          </div>

          <div className="space-y-6">
            {categories.map((category) => {
              const categoryItems = faqItems.filter(
                (item) => item.category === category,
              );
              return (
                <div
                  key={category}
                  id={`faq-${category.toLowerCase()}`}
                  ref={(el) => {
                    categoryRefs.current[category] = el;
                  }}
                  className={cn(
                    'rounded-xl px-6',
                    activeCategory === category
                      ? 'bg-background'
                      : 'bg-background/40',
                  )}
                  style={{ scrollMargin: `${TOP_PADDING}px` }}
                >
                  <Accordion
                    type="single"
                    collapsible
                    defaultValue={`${categories[0]}-0`}
                    className="w-full"
                  >
                    {categoryItems.map((item, i) => (
                      <AccordionItem
                        key={i}
                        value={`${category}-${i}`}
                        className="border-muted border-b last:border-0"
                      >
                        <AccordionTrigger className="text-base font-medium hover:no-underline">
                          {item.question}
                        </AccordionTrigger>
                        <AccordionContent className="text-muted-foreground text-base font-medium">
                          {item.answer}
                        </AccordionContent>
                      </AccordionItem>
                    ))}
                  </Accordion>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};
