import Image from 'next/image';
import Link from 'next/link';

import { ArrowRight } from 'lucide-react';

import { Button } from '../landing-ui/button';

const About = () => {
  return (
    <section className="bg-mint-50 py-24 md:py-32">
      <div className="container">
        <div className="max-w-xl lg:translate-x-24">
          <h2 className="text-muted-foreground mb-4 text-2xl font-semibold md:text-3xl">
            About Us
          </h2>

          <h1 className="max-w-[600px] flex-1 text-3xl leading-13 font-semibold tracking-tight text-balance md:text-4xl lg:text-5xl">
            We&apos;re Lomex AI. We&apos;re building the intelligent platform
            that helps teams across the Nordics work smarter.
          </h1>
        </div>

        {/* Large Image Below */}
        <div className="relative mt-12 flex items-start gap-4">
          <div className="max-lg:-translate-x-20">
            <Image
              src="/images/about/1.webp"
              alt="Modern workspace with an iMac displaying 'DO MORE'"
              width={770}
              height={444}
              className="aspect-video object-cover"
            />
          </div>
          {/* Right Column - Image */}
          <div className="border-mint-50 -right-10 bottom-0 aspect-[1.5/1.4] w-[max(20vw,220px)] translate-y-20 max-lg:absolute max-lg:border-[16px] lg:-translate-y-20">
            <Image
              src="/images/about/2.webp"
              alt="Person working on a laptop"
              fill
              className="object-cover"
            />
          </div>
        </div>

        {/* Text Below Image */}
        <div className="mt-28 max-w-xl lg:mt-10 lg:translate-x-24">
          <p className="text-lg leading-6">
            The way teams handle information has changed — and will keep
            changing. We believe AI should be practical, accessible, and built
            for real work. Not just demos. That conviction is the foundation
            Lomex AI is built on.
          </p>
        </div>

        <div className="mt-6 space-y-6 md:mt-8 md:space-y-8 lg:mt-10 lg:space-y-10">
          {/* Dynamic System Section */}
          <h2 className="max-w-xl text-2xl leading-8 font-semibold md:text-3xl lg:translate-x-24">
            We were always told that AI tools can&apos;t be simple and powerful
            at the same time.
          </h2>
          <p className="max-w-xl text-lg lg:translate-x-24">
            Most AI tools are either too generic to be useful or too complex to
            be adopted. We have spent years working with businesses across the
            Nordics, watching teams struggle with information overload and
            fragmented tooling. We knew there had to be a better way — so we
            built it.
          </p>
          <div className="grid gap-6 py-6 md:grid-cols-2 lg:py-10">
            <Image
              src="/images/about/3.webp"
              alt="Team members collaborating"
              width={600}
              height={400}
            />
            <Image
              src="/images/about/4.webp"
              alt="Team meeting in a conference room"
              width={600}
              height={400}
            />
          </div>

          {/* Timeline Section */}
          <p className="ml-auto max-w-xl text-lg leading-6 lg:-translate-x-24">
            Lomex AI was founded in northern Sweden with a clear mission: make
            AI genuinely useful for the teams that need it most. Every feature
            we ship is driven by real user feedback — no unnecessary complexity,
            no bloat, just tools that work.
          </p>

          <h2 className="ml-auto max-w-xl text-2xl leading-8 font-semibold md:text-3xl lg:-translate-x-24">
            We are a small, focused team — and that is exactly how we like it.
          </h2>
          <div className="ml-auto max-w-xl text-lg leading-6 lg:-translate-x-24">
            <p>
              We are founder-owned, sustainable, and obsessively focused on
              delivering value to our users. We keep our team lean so every
              decision is intentional and every feature ships with care.
              If you&apos;d like to work with us or join the team, reach out:
            </p>
            <Button
              variant="outline"
              size="lg"
              className="border-foreground/20 mt-6 rounded-sm border md:mt-8 lg:mt-10"
            >
              <Link href="#" className="">
                <span className="flex items-center gap-2 text-start whitespace-pre-wrap">
                  View Open roles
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
