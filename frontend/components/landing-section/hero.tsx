'use client';
import { useState, useEffect, useMemo } from 'react';

import Image from 'next/image';
import Link from 'next/link';

import Autoplay from 'embla-carousel-autoplay';
import {
  Blend,
  ChartNoAxesColumn,
  CircleDot,
  Diamond,
} from 'lucide-react';

import { Button } from '@/components/landing-ui/button';
import {
  Carousel,
  CarouselContent,
  CarouselItem,
} from '@/components/landing-ui/carousel';
import type { CarouselApi } from '@/components/landing-ui/carousel';
import { cn } from '@/lib/utils';
import { useCMS, useLandingLanguage } from '@/context/landingContentContext';

const FEATURE_ICONS = [CircleDot, Diamond, Blend, ChartNoAxesColumn];

const Hero = () => {
  const [currentSlide, setCurrentSlide] = useState(0);
  const [api, setApi] = useState<CarouselApi>();
  const { lang } = useLandingLanguage();

  const SLIDES = useMemo(
    () =>
      lang === 'sv'
        ? [
            { image: '/images/homepage/hero.webp', label: 'Kanban' },
            { image: '/images/homepage/hero2.webp', label: 'Ärenden' },
            { image: '/images/homepage/hero3.webp', label: 'Nytt ärende' },
          ]
        : [
            { image: '/images/homepage/hero.webp', label: 'Kanban' },
            { image: '/images/homepage/hero2.webp', label: 'Issues' },
            { image: '/images/homepage/hero3.webp', label: 'Add Issues' },
          ],
    [lang],
  );

  const headline = useCMS('hero', 'headline', {
    en: 'Your team, powered by AI',
    sv: 'Ert team, drivet av AI',
  });
  const subheadline = useCMS('hero', 'subheadline', {
    en: 'Lomex AI is the intelligent workspace for AI chat, smart documents, and team memory.',
    sv: 'Lomex AI är den intelligenta arbetsytan för AI-chatt, smarta dokument och teamminne.',
  });
  const ctaButton = useCMS('hero', 'cta_button', {
    en: 'Get started',
    sv: 'Kom igång',
  });

  const featureKeys = [
    {
      titleKey: 'feature1_title',
      descKey: 'feature1_desc',
      defaultTitle: { en: 'AI Conversations', sv: 'AI-konversationer' },
      defaultDesc: {
        en: 'Chat with AI trained on your company data and documents.',
        sv: 'Chatta med AI tränad på ert företags data och dokument.',
      },
    },
    {
      titleKey: 'feature2_title',
      descKey: 'feature2_desc',
      defaultTitle: { en: 'Smart Documents', sv: 'Smarta dokument' },
      defaultDesc: {
        en: 'Upload, search, and analyse documents instantly.',
        sv: 'Ladda upp, sök och analysera dokument direkt.',
      },
    },
    {
      titleKey: 'feature3_title',
      descKey: 'feature3_desc',
      defaultTitle: { en: 'Team Memory', sv: 'Teaminternminne' },
      defaultDesc: {
        en: 'AI that remembers context across your entire team.',
        sv: 'AI som minns sammanhang i hela teamet.',
      },
    },
    {
      titleKey: 'feature4_title',
      descKey: 'feature4_desc',
      defaultTitle: { en: 'Voice & Audio', sv: 'Röst och ljud' },
      defaultDesc: {
        en: 'Transcribe, summarise, and act on voice inputs.',
        sv: 'Transkribera, sammanfatta och agera på röstinmatning.',
      },
    },
  ];

  const f1Title = useCMS('hero', 'feature1_title', featureKeys[0].defaultTitle);
  const f1Desc = useCMS('hero', 'feature1_desc', featureKeys[0].defaultDesc);
  const f2Title = useCMS('hero', 'feature2_title', featureKeys[1].defaultTitle);
  const f2Desc = useCMS('hero', 'feature2_desc', featureKeys[1].defaultDesc);
  const f3Title = useCMS('hero', 'feature3_title', featureKeys[2].defaultTitle);
  const f3Desc = useCMS('hero', 'feature3_desc', featureKeys[2].defaultDesc);
  const f4Title = useCMS('hero', 'feature4_title', featureKeys[3].defaultTitle);
  const f4Desc = useCMS('hero', 'feature4_desc', featureKeys[3].defaultDesc);

  const features = [
    { title: f1Title, description: f1Desc, icon: FEATURE_ICONS[0] },
    { title: f2Title, description: f2Desc, icon: FEATURE_ICONS[1] },
    { title: f3Title, description: f3Desc, icon: FEATURE_ICONS[2] },
    { title: f4Title, description: f4Desc, icon: FEATURE_ICONS[3] },
  ];

  useEffect(() => {
    if (!api) return;
    api.on('select', () => {
      setCurrentSlide(api.selectedScrollSnap());
    });
  }, [api]);

  return (
    <section className="bg-sand-100 relative overflow-hidden pt-16 md:pt-24 lg:pt-32">
      <div className="relative container grid gap-12 lg:grid-cols-[1fr_0.68fr]">
        {/* Gradient border */}
        <div className="to-foreground/27 absolute inset-x-0 bottom-0 z-10 -mr-[max(5rem,calc((100vw-80rem)/2+5rem))] h-px bg-linear-to-r from-transparent" />
        {/* Left side - Content */}
        <div className="space-y-8 lg:space-y-12">
          <div>
            <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl md:text-5xl lg:text-6xl">
              {headline}
            </h1>

            <p className="text-sand-700 font-inter-tight mt-3 text-3xl leading-13 font-medium md:text-4xl lg:text-5xl">
              {subheadline}
            </p>
          </div>

          {/* Features */}
          <div className="grid grid-cols-2 gap-5">
            {features.map((feature) => {
              const Icon = feature.icon;
              return (
                <div
                  key={feature.title}
                  className="flex max-w-[250px] gap-2.5 lg:gap-5"
                >
                  <Icon className="mt-1 size-4 shrink-0 lg:size-5" />
                  <div>
                    <h2 className="font-inter font-semibold">
                      {feature.title}
                    </h2>
                    <p className="text-muted-foreground text-sm">
                      {feature.description}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <Button asChild aria-label={ctaButton}>
              <Link href="/register">{ctaButton}</Link>
            </Button>
          </div>

          <SlideIndicator
            currentSlide={currentSlide}
            slides={SLIDES}
            className="mb-4! max-lg:hidden"
            api={api}
            lang={lang}
          />
        </div>

        {/* Right side - Carousel */}
        <div className="relative -mr-[max(5rem,calc((100vw-80rem)/2+5rem))] shadow-xl max-lg:translate-x-10 lg:shadow-2xl">
          <Carousel
            className="size-full [&>div]:size-full"
            setApi={setApi}
            opts={{ loop: true }}
            plugins={[Autoplay({ delay: 5000, stopOnInteraction: false })]}
          >
            <CarouselContent className="size-full">
              {SLIDES.map((slide, index) => (
                <CarouselItem key={index}>
                  <div className="relative size-full min-h-[30rem] overflow-hidden rounded-t-xl">
                    <Image
                      src={slide.image}
                      alt={
                        lang === 'sv'
                          ? `Lomex AI-gränssnitt: ${slide.label}`
                          : `Lomex AI product interface showing ${slide.label}`
                      }
                      fill
                      className="object-cover object-left-top"
                      priority={index === 0}
                    />
                  </div>
                </CarouselItem>
              ))}
            </CarouselContent>
          </Carousel>
        </div>
      </div>
      <SlideIndicator
        currentSlide={currentSlide}
        slides={SLIDES}
        className="mt-6 mb-8 lg:hidden"
        api={api}
        lang={lang}
      />
    </section>
  );
};

interface SlideIndicatorProps {
  currentSlide: number;
  slides: Array<{ label: string }>;
  className?: string;
  api: CarouselApi | null;
  lang: string;
}

const SlideIndicator = ({
  currentSlide,
  slides,
  className,
  api,
  lang,
}: SlideIndicatorProps) => {
  const ofWord = lang === 'sv' ? 'av' : 'of';
  return (
    <div className={cn('flex flex-col items-center font-medium', className)}>
      <div className="">
        <span className="text-sand-700">
          {currentSlide + 1} {ofWord} 3 —{' '}
        </span>
        <span className="text-primary">{slides[currentSlide].label}</span>
      </div>
      <div className="flex gap-2">
        {slides.map((_, index) => (
          <button
            key={index}
            onClick={() => api?.scrollTo(index)}
            aria-label={
              lang === 'sv'
                ? `Gå till bild ${index + 1}`
                : `Go to slide ${index + 1}`
            }
            className="py-2"
          >
            <div
              className={cn(
                'h-0.5 w-6 rounded-full transition-colors',
                index === currentSlide
                  ? 'bg-primary'
                  : 'bg-primary/20 hover:bg-primary/40',
              )}
            />
          </button>
        ))}
      </div>
    </div>
  );
};

export default Hero;
