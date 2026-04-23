'use client';

import Image from 'next/image';
import Link from 'next/link';

import { ArrowRight } from 'lucide-react';

import { Button } from '../landing-ui/button';
import { useLandingLanguage } from '@/context/landingContentContext';

const ABOUT = {
  en: {
    kicker: 'About Us',
    h1: "We're Lomex AI. We're building the intelligent platform that helps teams across the Nordics work smarter.",
    img1Alt: "Modern workspace with an iMac displaying 'DO MORE'",
    img2Alt: 'Person working on a laptop',
    p1: 'The way teams handle information has changed — and will keep changing. We believe AI should be practical, accessible, and built for real work. Not just demos. That conviction is the foundation Lomex AI is built on.',
    h2a: "We were always told that AI tools can't be simple and powerful at the same time.",
    p2: 'Most AI tools are either too generic to be useful or too complex to be adopted. We have spent years working with businesses across the Nordics, watching teams struggle with information overload and fragmented tooling. We knew there had to be a better way — so we built it.',
    img3Alt: 'Team members collaborating',
    img4Alt: 'Team meeting in a conference room',
    p3: 'Lomex AI was founded in northern Sweden with a clear mission: make AI genuinely useful for the teams that need it most. Every feature we ship is driven by real user feedback — no unnecessary complexity, no bloat, just tools that work.',
    h2b: 'We are a small, focused team — and that is exactly how we like it.',
    p4: "We are founder-owned, sustainable, and obsessively focused on delivering value to our users. We keep our team lean so every decision is intentional and every feature ships with care. If you'd like to work with us or join the team, reach out:",
    cta: 'View Open roles',
  },
  sv: {
    kicker: 'Om oss',
    h1: 'Vi är Lomex AI. Vi bygger den intelligenta plattformen som hjälper team i Norden att arbeta smartare.',
    img1Alt: 'Modernt kontor med iMac med texten DO MORE',
    img2Alt: 'Person som arbetar på laptop',
    p1: 'Sättet team hanterar information på har förändrats — och kommer att fortsätta förändras. Vi tror att AI ska vara praktiskt, tillgängligt och byggt för riktigt arbete. Inte bara demos. Den övertygelsen är grunden som Lomex AI vilar på.',
    h2a: 'Vi fick alltid höra att AI-verktyg inte kan vara enkla och kraftfulla på samma gång.',
    p2: 'De flesta AI-verktyg är antingen för generiska för att vara användbara eller för komplexa för att användas. Vi har i åratal arbetat med företag i Norden och sett team kämpa med informationsöverlast och splittrade verktyg. Vi visste att det fanns ett bättre sätt — så vi byggde det.',
    img3Alt: 'Teammedlemmar som samarbetar',
    img4Alt: 'Teammöte i konferensrum',
    p3: 'Lomex AI grundades i norra Sverige med ett tydligt uppdrag: göra AI verkligt användbart för de team som behöver det mest. Varje funktion drivs av riktig användaråterkoppling — ingen onödig komplexitet, ingen uppsvällning, bara verktyg som fungerar.',
    h2b: 'Vi är ett litet, fokuserat team — precis som vi vill ha det.',
    p4: 'Vi är grundarägda, hållbara och besatta av att leverera värde till våra användare. Vi håller teamet litet så att varje beslut är genomtänkt och varje release sker med omsorg. Vill ni samarbeta med oss eller gå med i teamet, hör av er:',
    cta: 'Se lediga roller',
  },
} as const;

const About = () => {
  const { lang } = useLandingLanguage();
  const t = ABOUT[lang === 'sv' ? 'sv' : 'en'];

  return (
    <section className="bg-mint-50 py-24 md:py-32">
      <div className="container">
        <div className="max-w-xl lg:translate-x-24">
          <h2 className="text-muted-foreground mb-4 text-2xl font-semibold md:text-3xl">
            {t.kicker}
          </h2>

          <h1 className="max-w-[600px] flex-1 text-3xl leading-13 font-semibold tracking-tight text-balance md:text-4xl lg:text-5xl">
            {t.h1}
          </h1>
        </div>

        <div className="relative mt-12 flex items-start gap-4">
          <div className="max-lg:-translate-x-20">
            <Image
              src="/images/about/1.webp"
              alt={t.img1Alt}
              width={770}
              height={444}
              className="aspect-video object-cover"
            />
          </div>
          <div className="border-mint-50 -right-10 bottom-0 aspect-[1.5/1.4] w-[max(20vw,220px)] translate-y-20 max-lg:absolute max-lg:border-[16px] lg:-translate-y-20">
            <Image
              src="/images/about/2.webp"
              alt={t.img2Alt}
              fill
              className="object-cover"
            />
          </div>
        </div>

        <div className="mt-28 max-w-xl lg:mt-10 lg:translate-x-24">
          <p className="text-lg leading-6">{t.p1}</p>
        </div>

        <div className="mt-6 space-y-6 md:mt-8 md:space-y-8 lg:mt-10 lg:space-y-10">
          <h2 className="max-w-xl text-2xl leading-8 font-semibold md:text-3xl lg:translate-x-24">
            {t.h2a}
          </h2>
          <p className="max-w-xl text-lg lg:translate-x-24">{t.p2}</p>
          <div className="grid gap-6 py-6 md:grid-cols-2 lg:py-10">
            <Image
              src="/images/about/3.webp"
              alt={t.img3Alt}
              width={600}
              height={400}
            />
            <Image
              src="/images/about/4.webp"
              alt={t.img4Alt}
              width={600}
              height={400}
            />
          </div>

          <p className="ml-auto max-w-xl text-lg leading-6 lg:-translate-x-24">
            {t.p3}
          </p>

          <h2 className="ml-auto max-w-xl text-2xl leading-8 font-semibold md:text-3xl lg:-translate-x-24">
            {t.h2b}
          </h2>
          <div className="ml-auto max-w-xl text-lg leading-6 lg:-translate-x-24">
            <p>{t.p4}</p>
            <Button
              variant="outline"
              size="lg"
              className="border-foreground/20 mt-6 rounded-sm border md:mt-8 lg:mt-10"
            >
              <Link href="#" className="">
                <span className="flex items-center gap-2 text-start whitespace-pre-wrap">
                  {t.cta}
                  <ArrowRight className="size-4 stroke-3" />
                </span>
              </Link>
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
};

export default About;
