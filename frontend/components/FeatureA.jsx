'use client';

import { Bug, Bell, Sparkles } from "lucide-react";

const cards = [
  {
    icon: <Bug className="size-10 fill-zinc-900 stroke-zinc-900" />,
    stat: "100%",
    label: "More bugs",
  },
  {
    icon: <Bell className="size-10 fill-zinc-900 stroke-zinc-900" />,
    stat: "121%",
    label: "More notifications",
  },
  {
    icon: <Sparkles className="size-10 fill-zinc-900 stroke-zinc-900" />,
    stat: "2x",
    label: "More chaotic",
  },
];

export default function Feature1Section() {
  return (
    <section id="feature1" className="py-16 md:py-28 lg:py-32 bg-white">
      <div className="max-w-7xl mx-auto px-6">

        {/* Heading row */}
        <div className="flex flex-col gap-3 md:flex-row">
          <h2 className="flex-1 text-3xl leading-tight font-semibold tracking-tight text-balance md:text-4xl lg:text-5xl text-zinc-900">
            Tailor made for post-modern product teams
          </h2>
          <p className="flex-1 text-lg font-medium text-zinc-500 md:max-w-md md:self-end">
            LomexAI is built on the habits that make the best product teams successful: staying focused, moving quickly, and always aiming for high-quality work.
          </p>
        </div>

        {/* Cards grid */}
        <div className="mt-8 grid gap-5 sm:grid-cols-2 md:mt-12 lg:mt-20 lg:grid-cols-3">
          {cards.map(({ icon, stat, label }) => (
            <div
              key={label}
              className="relative flex flex-col justify-between overflow-hidden rounded-[24px] bg-gradient-to-b from-stone-100 to-emerald-100"
              style={{ aspectRatio: "3.5/2.6" }}
            >
              {/* Icon */}
              <div className="p-8 pb-2">
                {icon}
              </div>

              {/* Stat + label */}
              <div className="p-6">
                <div className="text-6xl font-semibold tracking-tight text-zinc-900">{stat}</div>
                <div className="text-xl font-semibold tracking-tight text-zinc-900">{label}</div>
              </div>
            </div>
          ))}
        </div>

        {/* Footnote */}
        <p className="mt-6 text-end text-sm text-zinc-400">
          *average increase in comparison to Jira
        </p>
      </div>
    </section>
  );
}