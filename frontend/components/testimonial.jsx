'use client';

import { useState } from "react";
import { ChevronLeft, ChevronRight, ArrowRight } from "lucide-react";

const BASE = "https://lomex-ai-landingpage.vercel.app";

const testimonials = [
  {
    img: `${BASE}/images/homepage/testimonials/amy-chase.webp`,
    alt: "Amy Chase, PM",
    quote: "Thanks to LomexAI, we're finding new leads that we never would have found with legal methods.",
    name: "Amy Chase, PM",
    company: "Mercury Finance",
    featured: true,
  },
  {
    img: `${BASE}/images/homepage/testimonials/victoria-smith.webp`,
    alt: "Victoria Smith & Henry Vargas, Founders",
    quote: "Founder Mode is hard enough without having a really nice project management app.",
    name: "Victoria Smith & Henry Vargas, Founders",
    company: "Mercury Finance",
    featured: false,
  },
  {
    img: `${BASE}/images/homepage/testimonials/kevin-yam.webp`,
    alt: "Victoria Smith",
    quote: "Founder Mode is hard enough without having a really nice project management app.",
    name: "Victoria Smith",
    company: "Mercury Finance",
    featured: false,
  },
  {
    img: `${BASE}/images/homepage/testimonials/kundo-marta.webp`,
    alt: "Henry Vargas",
    quote: "Founder Mode is hard enough without having a really nice project management app.",
    name: "Henry Vargas",
    company: "Mercury Finance",
    featured: false,
  },
  {
    img: `${BASE}/images/homepage/testimonials/jonas-kotara.webp`,
    alt: "Jonas Kotara, Lead Engineer",
    quote: "I was able to replace 80% of my team with LomexAI bots so I can spend more time on my body.",
    name: "Jonas Kotara, Lead Engineer",
    company: "Mercury Finance",
    featured: false,
  },
];

export default function TestimonialsSection() {
  const [current, setCurrent] = useState(0);

  const prev = () => setCurrent(c => Math.max(0, c - 1));
  const next = () => setCurrent(c => Math.min(testimonials.length - 1, c + 1));

  return (
    <section className="bg-emerald-100 py-16 md:py-28 lg:py-32">
      <div className="max-w-7xl mx-auto px-6">

        {/* Heading */}
        <div className="flex flex-col gap-3 md:flex-row">
          <h2 className="flex-1 text-3xl font-semibold tracking-tight text-balance sm:text-4xl md:text-5xl lg:text-6xl text-zinc-900">
            Trusted by product builders
          </h2>
          <div className="flex flex-1 flex-col items-start gap-3 md:max-w-md md:self-end">
            <p className="text-lg font-medium text-zinc-600">
              LomexAI is built on the habits that make the best product teams successful: staying focused, moving quickly, and always aiming for high-quality work.
            </p>
            <a
              href="/customer-stories"
              className="group inline-flex items-center justify-center gap-2 rounded-sm text-sm font-semibold border border-zinc-200 bg-white shadow-sm hover:bg-zinc-50 transition-colors h-9 px-4 py-2 text-zinc-900"
            >
              Read our Customer Stories
              <ArrowRight className="ml-2 size-4 transition-transform group-hover:translate-x-1" />
            </a>
          </div>
        </div>

        {/* Carousel */}
        <div className="mt-8 md:mt-12 lg:mt-20">
          <div className="relative -mr-[max(2rem,calc((100vw-80rem)/2+5rem))] overflow-hidden">
            <div
              className="flex transition-transform duration-500 ease-in-out -ml-4"
              style={{ transform: `translateX(calc(-${current * 100}% / ${testimonials.length} * ${testimonials.length}))` }}
            >
              {testimonials.map((t, i) => (
                <div
                  key={i}
                  role="group"
                  aria-roledescription="slide"
                  className="min-w-0 shrink-0 grow-0 pl-4 basis-4/5 md:basis-1/2 lg:basis-[34%]"
                >
                  <div className={[
                    "rounded-xl h-full overflow-hidden border-[7px] transition-all",
                    t.featured
                      ? "bg-white border-zinc-900 shadow-sm"
                      : "bg-white border-emerald-200 text-emerald-700",
                  ].join(" ")}>
                    {/* Image */}
                    <div className="relative aspect-[4/3.3] w-full bg-emerald-100">
                      <img
                        src={t.img}
                        alt={t.alt}
                        loading="lazy"
                        decoding="async"
                        className={[
                          "absolute inset-0 h-full w-full object-cover transition-all object-top",
                          !t.featured && "mix-blend-luminosity",
                        ].filter(Boolean).join(" ")}
                      />
                    </div>
                    {/* Quote */}
                    <div className="p-6 pt-5 pb-7">
                      <blockquote className="text-lg leading-7 font-semibold tracking-tight text-balance md:text-xl lg:text-2xl text-zinc-900">
                        {t.quote}
                      </blockquote>
                    </div>
                    {/* Attribution */}
                    <div className="flex flex-col items-start p-6 pt-0">
                      <div className="font-semibold max-md:text-sm text-zinc-900">{t.name}</div>
                      <div className="text-zinc-500 text-xs md:text-sm">{t.company}</div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Controls */}
          <div className="mt-8 flex items-center justify-between gap-4">
            {/* Dots */}
            <div className="flex gap-2">
              {testimonials.map((_, i) => (
                <button
                  key={i}
                  aria-label={`Go to testimonial ${i + 1}`}
                  onClick={() => setCurrent(i)}
                  className={[
                    "size-4 rounded-full transition-colors",
                    i === current ? "bg-zinc-900" : "bg-zinc-300 hover:bg-zinc-400",
                  ].join(" ")}
                />
              ))}
            </div>
            {/* Prev / Next */}
            <div className="flex gap-2">
              <button
                onClick={prev}
                disabled={current === 0}
                className="inline-flex items-center justify-center size-11 rounded-full border border-zinc-200 bg-white/60 hover:bg-white/80 transition-colors disabled:opacity-40"
              >
                <ChevronLeft className="size-6" />
                <span className="sr-only">Previous slide</span>
              </button>
              <button
                onClick={next}
                disabled={current === testimonials.length - 1}
                className="inline-flex items-center justify-center size-11 rounded-full border border-zinc-200 bg-white/60 hover:bg-white/80 transition-colors disabled:opacity-40"
              >
                <ChevronRight className="size-6" />
                <span className="sr-only">Next slide</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}