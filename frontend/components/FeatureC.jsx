'use client';

import { useState } from "react";
import { CircleDot, Blend, Diamond, ChartNoAxesColumn } from "lucide-react";

const BASE = "https://lomex-ai-landingpage.vercel.app";

const tabs = [
  {
    key: "Workflows",
    icon: <CircleDot className="size-7 md:size-8 lg:size-9" />,
    title: "Tailored workflows",
    desc: "Track progress across custom issue flows for your team.",
    panelTitle: "Issue tracking without the noise.",
    panelDesc: "Simple, robust, and blazingly fast. LomexAI is designed with developer ergonomics in mind. It's the first issue tracker your team will actually enjoy using.",
    img: `${BASE}/images/homepage/features-tabs/1.webp`,
    alt: "Tailored workflows",
  },
  {
    key: "Projects",
    icon: <Blend className="size-7 md:size-8 lg:size-9" />,
    title: "Cross-team projects",
    desc: "Collaborate across teams and departments.",
    panelTitle: "Work across teams seamlessly.",
    panelDesc: "LomexAI connects your teams with shared projects, dependencies, and cross-functional views — all in one place.",
    img: `${BASE}/images/homepage/features-tabs/2.webp`,
    alt: "Cross-team projects",
  },
  {
    key: "Milestones",
    icon: <Diamond className="size-7 md:size-8 lg:size-9" />,
    title: "Milestones",
    desc: "Break projects down into concrete phases.",
    panelTitle: "Ship with confidence.",
    panelDesc: "Define milestones, track what's left, and keep everyone aligned on what matters most.",
    img: `${BASE}/images/homepage/features-tabs/3.webp`,
    alt: "Milestones",
  },
  {
    key: "Insights",
    icon: <ChartNoAxesColumn className="size-7 md:size-8 lg:size-9" />,
    title: "Progress insights",
    desc: "Track scope, velocity, and progress over time.",
    panelTitle: "Data that actually helps.",
    panelDesc: "Understand your team's velocity, track scope changes, and forecast delivery dates with confidence.",
    img: `${BASE}/images/homepage/features-tabs/4.webp`,
    alt: "Progress insights",
  },
];

export default function Feature3Section() {
  const [active, setActive] = useState(0);
  const tab = tabs[active];

  return (
    <section id="feature3" className="bg-emerald-50 py-16 md:py-28 lg:py-32">
      <div className="max-w-7xl mx-auto px-6">

        {/* Heading row */}
        <div className="flex flex-col gap-3 md:flex-row">
          <h2 className="flex-1 text-3xl font-semibold tracking-tight text-balance md:text-4xl lg:text-5xl text-zinc-900">
            LomexAI your feature development
          </h2>
          <p className="flex-1 text-lg font-medium text-zinc-500 md:max-w-md md:self-end">
            LomexAI is built on the habits that make the best product teams successful: staying focused, moving quickly, and always aiming for high-quality work.
          </p>
        </div>

        {/* Tabs + Panel */}
        <div className="mt-8 flex gap-4 max-lg:flex-col-reverse md:mt-12 lg:mt-20">

          {/* Tab list */}
          <div
            role="tablist"
            aria-orientation="vertical"
            className="flex h-auto items-center justify-start overflow-x-auto rounded-xl bg-black/[0.03] p-1.5 lg:basis-1/4 lg:flex-col"
          >
            {tabs.map((t, i) => (
              <button
                key={t.key}
                type="button"
                role="tab"
                aria-selected={i === active}
                onClick={() => setActive(i)}
                className={[
                  "inline-flex items-center w-full min-w-[200px] flex-1 justify-start rounded-lg px-4 py-3 lg:px-6 lg:py-4 text-sm font-medium text-start whitespace-normal transition-colors duration-300",
                  i === active
                    ? "bg-white text-zinc-900 shadow-xl"
                    : "text-zinc-600 hover:text-zinc-900",
                ].join(" ")}
              >
                <div>
                  {t.icon}
                  <h3 className="mt-3 font-semibold">{t.title}</h3>
                  <p className="text-zinc-500 mt-1 text-sm">{t.desc}</p>
                </div>
              </button>
            ))}
          </div>

          {/* Panel */}
          <div
            role="tabpanel"
            className="bg-white m-0 flex-1 overflow-hidden rounded-xl"
          >
            <div className="max-w-2xl p-5 text-lg text-balance lg:p-7">
              <h4 className="inline font-semibold text-zinc-900">{tab.panelTitle} </h4>
              <span className="text-zinc-500 mt-2 font-medium text-pretty">{tab.panelDesc}</span>
            </div>
            <div className="relative h-[420px] rounded-lg lg:h-[500px]">
              <img
                src={tab.img}
                alt={tab.alt}
                loading="lazy"
                decoding="async"
                className="absolute inset-0 h-full w-full object-cover object-left-top md:[transform:translateX(5rem)] [transform:translateX(1.25rem)]"
              />
            </div>
          </div>

        </div>
      </div>
    </section>
  );
}