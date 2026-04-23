'use client';
import { useEffect, useState } from 'react';

import Image from 'next/image';
import Link from 'next/link';

import { ArrowRight } from 'lucide-react';

import { Button } from '@/components/landing-ui/button';
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
} from '@/components/landing-ui/card';
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
  CarouselApi,
} from '@/components/landing-ui/carousel';
import { cn } from '@/lib/utils';
import { useCMS, useLandingLanguage } from '@/context/landingContentContext';

const TESTIMONIAL_IMAGES = [
  { image: '/images/homepage/testimonials/amy-chase.webp', className: 'object-top' },
  { image: '/images/homepage/testimonials/victoria-smith.webp', className: '' },
  { image: '/images/homepage/testimonials/kevin-yam.webp', className: 'object-top' },
  { image: '/images/homepage/testimonials/kundo-marta.webp', className: 'object-top' },
  { image: '/images/homepage/testimonials/jonas-kotara.webp', className: 'object-top' },
];

export default function Testimonials() {
  const [api, setApi] = useState<CarouselApi>();
  const [current, setCurrent] = useState(0);
  const { lang } = useLandingLanguage();

  const headline = useCMS('testimonials', 'headline', {
    en: 'Trusted by teams across Sweden',
    sv: 'Betrodd av team i hela Sverige',
  });
  const description = useCMS('testimonials', 'description', {
    en: 'Lomex AI is trusted by teams across Sweden and beyond — helping organisations work smarter, move faster, and get more done with the power of AI.',
    sv: 'Lomex AI används av team i Sverige och internationellt — och hjälper organisationer att arbeta smartare, snabbare och få mer gjort med AI.',
  });
  const ctaButton = useCMS('testimonials', 'cta_button', {
    en: 'Get in touch with us',
    sv: 'Kontakta oss',
  });

  const t1Quote = useCMS('testimonials', 't1_quote', {
    en: 'Lomex AI has completely changed how our team handles information. We spend half the time finding answers now.',
    sv: 'Lomex AI har helt förändrat hur vårt team hanterar information. Vi lägger halva tiden på att hitta svar nu.',
  });
  const t1Author = useCMS('testimonials', 't1_author', {
    en: 'Anna Lindström, Project Manager',
    sv: 'Anna Lindström, projektledare',
  });
  const t1Company = useCMS('testimonials', 't1_company', {
    en: 'Nordic Solutions AB',
    sv: 'Nordic Solutions AB',
  });

  const t2Quote = useCMS('testimonials', 't2_quote', {
    en: 'The document analysis alone is worth it. What used to take our team hours now takes minutes.',
    sv: 'Själva dokumentanalysen är värd priset. Det som tog timmar tar nu minuter.',
  });
  const t2Author = useCMS('testimonials', 't2_author', {
    en: 'Erik Björk & Sara Hansson, Founders',
    sv: 'Erik Björk och Sara Hansson, grundare',
  });
  const t2Company = useCMS('testimonials', 't2_company', {
    en: 'Norr Ventures',
    sv: 'Norr Ventures',
  });

  const t3Quote = useCMS('testimonials', 't3_quote', {
    en: 'Having an AI that actually remembers our previous conversations and decisions is a genuine game-changer.',
    sv: 'Att ha en AI som verkligen minns våra tidigare samtal och beslut är en rejäl game changer.',
  });
  const t3Author = useCMS('testimonials', 't3_author', {
    en: 'Sara Hansson, Lead Engineer',
    sv: 'Sara Hansson, lead engineer',
  });
  const t3Company = useCMS('testimonials', 't3_company', {
    en: 'Norr Ventures',
    sv: 'Norr Ventures',
  });

  const t4Quote = useCMS('testimonials', 't4_quote', {
    en: 'We onboarded our whole team in an afternoon. The interface is clean, fast, and just works.',
    sv: 'Vi onboardade hela teamet på en eftermiddag. Gränssnittet är rent, snabbt och bara fungerar.',
  });
  const t4Author = useCMS('testimonials', 't4_author', {
    en: 'Magnus Eriksson, Operations',
    sv: 'Magnus Eriksson, drift',
  });
  const t4Company = useCMS('testimonials', 't4_company', {
    en: 'Norrland Tech',
    sv: 'Norrland Tech',
  });

  const t5Quote = useCMS('testimonials', 't5_quote', {
    en: 'Lomex AI gives our consultants instant access to the right information, right when they need it.',
    sv: 'Lomex AI ger våra konsulter rätt information direkt när de behöver den.',
  });
  const t5Author = useCMS('testimonials', 't5_author', {
    en: 'Lena Bergström, Managing Director',
    sv: 'Lena Bergström, vd',
  });
  const t5Company = useCMS('testimonials', 't5_company', {
    en: 'Arctic Consulting Group',
    sv: 'Arctic Consulting Group',
  });

  const TESTIMONIALS = [
    { quote: t1Quote, author: t1Author, company: t1Company, ...TESTIMONIAL_IMAGES[0] },
    { quote: t2Quote, author: t2Author, company: t2Company, ...TESTIMONIAL_IMAGES[1] },
    { quote: t3Quote, author: t3Author, company: t3Company, ...TESTIMONIAL_IMAGES[2] },
    { quote: t4Quote, author: t4Author, company: t4Company, ...TESTIMONIAL_IMAGES[3] },
    { quote: t5Quote, author: t5Author, company: t5Company, ...TESTIMONIAL_IMAGES[4] },
  ];

  useEffect(() => {
    if (!api) return;
    api.on('select', () => {
      setCurrent(api.selectedScrollSnap());
    });
  }, [api]);

  return (
    <section className="bg-mint py-16 md:py-28 lg:py-32">
      <div className="container">
        <div className="flex flex-col gap-3 md:flex-row">
          <h2 className="flex-1 text-3xl font-semibold tracking-tight text-balance sm:text-4xl md:text-5xl lg:text-6xl">
            {headline}
          </h2>
          <div className="flex flex-1 flex-col items-start gap-3 md:max-w-md md:self-end">
            <p className="text-lg font-medium text-gray-700 dark:text-gray-300">
              {description}
            </p>
            <Button asChild variant="outline" className="group">
              <Link href="/contact">
                {ctaButton}
                <ArrowRight className="ml-2 size-4 transition-transform group-hover:translate-x-1" />
              </Link>
            </Button>
          </div>
        </div>

        <div className="mt-8 md:mt-12 lg:mt-20">
          <Carousel
            opts={{ align: 'start', loop: true }}
            setApi={setApi}
            className="w-full"
          >
            <div className="relative -mr-[max(2rem,calc((100vw-80rem)/2+5rem))]">
              <CarouselContent className="">
                {TESTIMONIALS.map((testimonial, index) => (
                  <CarouselItem
                    key={index}
                    className="basis-4/5 md:basis-1/2 lg:basis-[34%]"
                  >
                    <Card
                      className={`h-full overflow-hidden border-[7px] transition-all ${
                        current === index
                          ? 'border-foreground'
                          : 'border-mint text-emerald-600 shadow-none'
                      }`}
                    >
                      <CardHeader className="p-0">
                        <div className={cn('relative aspect-[4/3.3] w-full bg-emerald-600/20')}>
                          <div className="absolute inset-0">
                            <Image
                              src={testimonial.image}
                              alt={testimonial.author}
                              fill
                              className={cn(
                                'object-cover transition-all',
                                testimonial.className,
                                current != index && 'mix-blend-luminosity',
                              )}
                            />
                          </div>
                        </div>
                      </CardHeader>
                      <CardContent className="pt-5 pb-7">
                        <blockquote className="text-lg leading-7 font-semibold tracking-tight text-balance md:text-xl lg:text-2xl">
                          {testimonial.quote}
                        </blockquote>
                      </CardContent>
                      <CardFooter className="flex-col items-start">
                        <div className="font-semibold max-md:text-sm">
                          {testimonial.author}
                        </div>
                        <div className="text-muted-foreground text-xs md:text-sm">
                          {testimonial.company}
                        </div>
                      </CardFooter>
                    </Card>
                  </CarouselItem>
                ))}
              </CarouselContent>
            </div>

            <div className="container">
              <div className="mt-8 flex items-center justify-between gap-4">
                <div className="flex gap-2">
                  {TESTIMONIALS.map((_, index) => (
                    <button
                      key={index}
                      className={`size-4 rounded-full transition-colors ${
                        current === index
                          ? 'bg-background'
                          : 'bg-background/40 hover:bg-background/60'
                      }`}
                      onClick={() => api?.scrollTo(index)}
                      aria-label={
                        lang === 'sv'
                          ? `Gå till omdöme ${index + 1}`
                          : `Go to testimonial ${index + 1}`
                      }
                    />
                  ))}
                </div>
                <div className="flex gap-2">
                  <CarouselPrevious className="bg-background/40 hover:bg-background/60 static size-11 translate-y-0 [&>svg]:size-6" />
                  <CarouselNext className="bg-background/40 hover:bg-background/60 static size-11 translate-y-0 [&>svg]:size-6" />
                </div>
              </div>
            </div>
          </Carousel>
        </div>
      </div>
    </section>
  );
}
