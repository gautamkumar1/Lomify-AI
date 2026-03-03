'use client';

import { useState } from "react";
import { ChevronDown } from "lucide-react";

const col1 = [
  { q: "What is LomexAI?",                                    a: "LomexAI is a fit-for-purpose project management tool built for modern software product teams." },
  { q: "How is LomexAI different from Linear and Jira?",      a: "LomexAI is focused on combining strategy and execution in one place — built on the habits that make the best product teams successful." },
  { q: "How do I update my account?",                         a: "Head to Settings → Account to update your profile, email, or billing information." },
  { q: "Is support free, or do I need to Google everything?", a: "Support is included on all plans. We also have comprehensive docs so you can help yourself anytime." },
  { q: "Are you going to be subsumed by AI?",                 a: "We use AI to enhance your workflow — not replace you. LomexAI puts AI where it belongs: as your co-pilot, not your boss." },
];

const col2 = [
  { q: "Are you going to be subsumed by AI?",              a: "We use AI to enhance your workflow — not replace you. LomexAI puts AI where it belongs: as your co-pilot, not your boss." },
  { q: "How do I update my account?",                      a: "Head to Settings → Account to update your profile, email, or billing information." },
  { q: "What if I break my laptop using this app?",        a: "LomexAI is a web app, so your laptop is safe. We can't help if you throw it across the room though." },
  { q: "What is the best metaphor for using LLMs?",        a: "Think of an LLM like a very well-read intern: incredibly knowledgeable, sometimes confidently wrong, always fast." },
];

function AccordionItem({ q, a, borderTop = false }) {
  const [open, setOpen] = useState(false);
  return (
    <div className={`border-b border-zinc-200 ${borderTop ? "border-t" : ""}`}>
      <h3 className="flex">
        <button
          type="button"
          aria-expanded={open}
          onClick={() => setOpen(o => !o)}
          className="flex flex-1 items-center justify-between py-4 text-left text-sm font-medium text-zinc-700 transition-all hover:underline"
        >
          {q}
          <ChevronDown
            className={[
              "text-zinc-400 size-4 shrink-0 transition-transform duration-200",
              open ? "rotate-180" : "",
            ].join(" ")}
          />
        </button>
      </h3>
      {open && (
        <div className="pb-4 text-sm text-zinc-500 overflow-hidden">
          {a}
        </div>
      )}
    </div>
  );
}

export default function FAQSection() {
  return (
    <section id="faq" className="pb-16 md:pb-28 lg:pb-32 pt-16 md:pt-20 bg-white">
      <div className="max-w-5xl mx-auto px-6">
        <h2 className="text-center text-2xl font-semibold tracking-tight lg:text-3xl text-zinc-900">
          Frequently Asked Questions
        </h2>
        <div className="mt-6 grid gap-x-12 md:mt-10 md:grid-cols-2 lg:mt-14">
          <div className="text-zinc-500 border-t border-zinc-200">
            {col1.map((item) => <AccordionItem key={item.q} q={item.q} a={item.a} />)}
          </div>
          <div className="text-zinc-500 md:border-t border-zinc-200">
            {col2.map((item) => <AccordionItem key={item.q} q={item.q} a={item.a} />)}
          </div>
        </div>
      </div>
    </section>
  );
}