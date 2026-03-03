'use client';

import { useState } from "react";
import { CircleDot, Diamond, Blend, ChartNoAxesColumn, ArrowRight } from "lucide-react";

const slides = [
  { src: "https://lomex-ai-landingpage.vercel.app/images/homepage/hero.webp",  alt: "LomexAI product interface showing Kanban",    label: "Kanban"     },
  { src: "https://lomex-ai-landingpage.vercel.app/images/homepage/hero2.webp", alt: "LomexAI product interface showing Issues",     label: "Issues"     },
  { src: "https://lomex-ai-landingpage.vercel.app/images/homepage/hero3.webp", alt: "LomexAI product interface showing Add Issues", label: "Add Issues" },
];

const features = [
  { Icon: CircleDot,         title: "Tailored workflows",  desc: "Track progress across custom issue flows for your team." },
  { Icon: Diamond,           title: "Milestones",          desc: "Break projects down into concrete phases."               },
  { Icon: Blend,             title: "Cross-team projects", desc: "Collaborate across teams and departments."               },
  { Icon: ChartNoAxesColumn, title: "Progress insights",   desc: "Track scope, velocity, and progress over time."          },
];

export default function HeroSection() {
  const [current, setCurrent] = useState(0);

  const Dots = ({ className = "" }) => (
    <div className={"flex flex-col items-center font-medium " + className}>
      <div className="text-sm">
        <span className="text-stone-500">{current + 1} of {slides.length} — </span>
        <span className="text-zinc-900">{slides[current].label}</span>
      </div>
      <div className="flex gap-2 mt-1">
        {slides.map((_, i) => (
          <button
            key={i}
            aria-label={"Go to slide " + (i + 1)}
            onClick={() => setCurrent(i)}
            className="py-2"
          >
            <div
              className={
                "h-0.5 w-6 rounded-full transition-colors " +
                (i === current ? "bg-zinc-900" : "bg-zinc-900/20 hover:bg-zinc-900/40")
              }
            />
          </button>
        ))}
      </div>
    </div>
  );

  return (
    <section className="bg-stone-100 relative overflow-hidden pt-16 md:pt-24 lg:pt-32">
      <div className="relative max-w-7xl mx-auto px-6 grid gap-12 lg:grid-cols-[1fr_0.68fr]">

        {/* Bottom divider line */}
        <div className="absolute inset-x-0 bottom-0 z-10 h-px bg-gradient-to-r from-transparent to-zinc-900/20" />

        {/* ── LEFT COLUMN ── */}
        <div className="space-y-8 lg:space-y-12">

          {/* Headings */}
          <div>
            <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl md:text-5xl lg:text-6xl text-zinc-900">
              Strategy guides product
            </h1>
            <p className="text-stone-600 mt-3 text-2xl leading-snug font-medium md:text-3xl lg:text-4xl">
              LomexAI is the fit-for-purpose tool for planning and building modern software products.
            </p>
          </div>

          {/* Features grid */}
          <div className="grid grid-cols-2 gap-5">
            {features.map(({ Icon, title, desc }) => (
              <div key={title} className="flex max-w-[250px] gap-2.5 lg:gap-5">
                <Icon className="mt-1 size-4 shrink-0 lg:size-5 text-zinc-700" />
                <div>
                  <h2 className="font-semibold text-sm text-zinc-900">{title}</h2>
                  <p className="text-sm text-zinc-500">{desc}</p>
                </div>
              </div>
            ))}
          </div>

          {/* CTA buttons */}
          <div className="flex flex-wrap items-center gap-4">
            <button
              aria-label="Get started"
              className="inline-flex items-center justify-center gap-2 rounded-sm text-sm font-semibold bg-zinc-900 text-white shadow-sm hover:bg-zinc-800 transition-colors h-9 px-4 py-2"
            >
              Get started
            </button>
            <a href="#LomexAI-news" className="max-sm:hidden">
              <button
                aria-label="LomexAI raises $12M from Roba Ventures"
                className="inline-flex items-center justify-center gap-2 rounded-sm text-sm font-semibold border border-zinc-200 bg-white shadow-sm hover:bg-zinc-50 transition-colors h-9 px-4 py-2 text-zinc-900"
              >
                LomexAI raises $12M from Roba Ventures
                <ArrowRight className="size-4 stroke-[3]" />
              </button>
            </a>
          </div>

          {/* Desktop dots */}
          <Dots className="mb-4 max-lg:hidden" />
        </div>

        {/* ── RIGHT COLUMN — Carousel ── */}
        <div className="-mr-[max(5rem,calc((100vw-80rem)/2+5rem))] shadow-xl max-lg:translate-x-10 lg:shadow-2xl overflow-hidden rounded-t-xl">
          {/* Track */}
          <div
            className="flex transition-transform duration-500 ease-in-out"
            style={{ transform: `translateX(-${current * 100}%)` }}
          >
            {slides.map((slide, i) => (
              <div
                key={i}
                role="group"
                aria-roledescription="slide"
                className="min-w-full shrink-0"
              >
                <div className="relative w-full min-h-[30rem]">
                  <img
                    src={slide.src}
                    alt={slide.alt}
                    loading={i === 0 ? "eager" : "lazy"}
                    decoding="async"
                    className="w-full h-full object-cover object-left-top absolute inset-0"
                    style={{ minHeight: "30rem" }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Mobile dots */}
      <Dots className="mt-6 mb-8 lg:hidden" />
    </section>
  );
}