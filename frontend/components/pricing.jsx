'use client';

import { useState } from "react";
import { Check } from "lucide-react";

const plans = [
  {
    name: "Free",
    price: { monthly: "$0", annual: "$0" },
    cta: "Get started",
    ctaStyle: "border",
    featured: false,
    features: ["Unlimited members", "2 teams", "500 issues", "Slack and Github integrations"],
  },
  {
    name: "Startup",
    price: { monthly: "$8", annual: "$60" },
    priceSuffix: " per user/annum",
    cta: "7 day free trial",
    ctaStyle: "solid",
    featured: true,
    features: ["All free plan features and...", "LomexAI AI", "Unlimited teams", "Unlimited issues and file uploads", "LomexAI Insights", "Admin roles"],
  },
  {
    name: "Enterprise",
    price: { monthly: "$12", annual: "$120" },
    priceSuffix: " per user/annum",
    cta: "Get started",
    ctaStyle: "border",
    featured: false,
    features: ["All free plan features and...", "LomexAI AI", "Unlimited teams", "Unlimited issues and file uploads", "LomexAI Insights", "Admin roles"],
  },
];

export default function PricingSection() {
  const [annual, setAnnual] = useState(true);

  return (
    <section id="pricing" className="py-16 md:py-28 lg:py-32 bg-white">
      <div className="max-w-7xl mx-auto px-6">
        {/* Heading */}
        <div className="mx-auto max-w-3xl space-y-4 text-center">
          <h2 className="text-center text-3xl font-semibold tracking-tight sm:text-4xl md:text-5xl lg:text-6xl text-zinc-900">
            Pricing
          </h2>
          <p className="text-zinc-500 text-lg text-balance">
            Use LomexAI for free with your whole team. Upgrade to enable unlimited issues, enhanced security controls, and additional features.
          </p>
          {/* Toggle */}
          <div className="inline-flex items-center gap-2">
            <button
              type="button"
              role="switch"
              aria-checked={annual}
              onClick={() => setAnnual(a => !a)}
              className={[
                "inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent shadow-sm transition-colors",
                annual ? "bg-zinc-900" : "bg-zinc-300",
              ].join(" ")}
              aria-label="Toggle annual billing"
            >
              <span
                className={[
                  "bg-white pointer-events-none block h-4 w-4 rounded-full shadow-lg transition-transform",
                  annual ? "translate-x-4" : "translate-x-0",
                ].join(" ")}
              />
            </button>
            <span className="text-sm font-medium text-zinc-700">Billed annually</span>
          </div>
        </div>

        {/* Cards */}
        <div className="mt-8 grid gap-8 sm:grid-cols-2 md:mt-12 lg:mt-20 lg:grid-cols-3 items-center">
          {plans.map((plan) => {
            const card = (
              <div
                className={[
                  "rounded-xl h-full border-none",
                  plan.featured
                    ? "bg-white relative ring-2 ring-zinc-900"
                    : "bg-zinc-100",
                ].join(" ")}
              >
                <div className="p-6">
                  <h3 className="text-2xl font-semibold text-zinc-900">{plan.name}</h3>
                  <div className="mt-2">
                    <p className="text-zinc-500 text-lg font-medium">
                      {annual ? plan.price.annual : plan.price.monthly}
                      {plan.priceSuffix}
                    </p>
                  </div>
                </div>
                <div className="p-6 pt-0 flex flex-col space-y-6">
                  <button
                    className={[
                      "inline-flex items-center justify-center gap-2 whitespace-nowrap text-sm font-semibold transition-colors h-10 rounded-lg px-8",
                      plan.ctaStyle === "solid"
                        ? "bg-zinc-900 text-white hover:bg-zinc-800"
                        : "border border-zinc-200 bg-white text-zinc-900 hover:bg-zinc-50",
                    ].join(" ")}
                  >
                    {plan.cta}
                  </button>
                  <div className="space-y-4">
                    {plan.features.map((f) => (
                      <div key={f} className="flex items-center gap-3">
                        <Check className="size-4 shrink-0 text-zinc-900" />
                        <span className="text-zinc-500 text-sm">{f}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            );

            return plan.featured ? (
              <div key={plan.name} className="from-emerald-100/70 to-stone-100 scale-[1.075] rounded-3xl bg-gradient-to-b p-3">
                {card}
              </div>
            ) : (
              <div key={plan.name}>{card}</div>
            );
          })}
        </div>
      </div>
    </section>
  );
}