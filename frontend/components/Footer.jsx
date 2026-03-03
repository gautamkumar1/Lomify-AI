'use client';

import { Facebook, Twitter, Linkedin } from "lucide-react";

const navLinks = [
  {
    title: "Product",
    links: [
      { label: "Home",     href: "/en"          },
      { label: "Feature1", href: "/en#feature1" },
      { label: "Feature2", href: "/en#feature2" },
      { label: "Feature3", href: "/en#feature3" },
    ],
  },
  {
    title: "Company",
    links: [
      { label: "About",   href: "/en/about"   },
      { label: "Pricing", href: "/en/pricing" },
    ],
  },
  {
    title: "Support",
    links: [
      { label: "FAQ",     href: "/en/faq"     },
      { label: "Contact", href: "/en/contact" },
    ],
  },
  {
    title: "Service",
    links: [
      { label: "Terms of service", href: "/en/terms"   },
      { label: "Privacy policy",   href: "/en/privacy" },
    ],
  },
];

export default function Footer() {
  return (
    <footer className="bg-zinc-900 text-white">
      {/* CTA banner */}
      <div className="border-zinc-700 mx-auto flex max-w-[95vw] flex-col items-center border-b py-10 text-center md:py-14 lg:py-20">
        <h2 className="max-w-[800px] text-5xl leading-none font-semibold tracking-tight text-balance lg:text-6xl">
          LomexAI starts now.{" "}
          <span className="text-zinc-500">Your future won&apos;t wait.</span>
        </h2>
        <a
          href="/en/get-started"
          className="inline-flex items-center justify-center gap-2 whitespace-nowrap text-sm font-semibold bg-white text-zinc-900 shadow-sm hover:bg-zinc-100 transition-colors h-10 rounded-lg px-8 mt-9"
        >
          Get started with 7 days free
        </a>
      </div>

      {/* Nav links */}
      <nav className="border-zinc-700/50 mx-auto max-w-[95vw] border-b py-6">
        <div className="max-w-7xl mx-auto px-6 flex flex-wrap gap-x-32 gap-y-20 md:justify-end md:gap-y-24 lg:gap-y-32">
          {navLinks.map(({ title, links }) => (
            <div key={title}>
              <h3 className="mb-6 font-medium lg:text-lg text-white">{title}</h3>
              <ul className="space-y-6">
                {links.map(({ label, href }) => (
                  <li key={label}>
                    <a href={href} className="lg:text-lg text-zinc-300 hover:text-zinc-500 transition-colors">
                      {label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </nav>

      {/* Bottom bar */}
      <div className="max-w-7xl mx-auto px-6 py-8">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="font-medium text-white">© 2026 LomexAI</p>
          <div className="flex items-center gap-6">
            {[
              { href: "https://facebook.com",  Icon: Facebook,  label: "Facebook"  },
              { href: "https://twitter.com",   Icon: Twitter,   label: "Twitter"   },
              { href: "https://linkedin.com",  Icon: Linkedin,  label: "LinkedIn"  },
            ].map(({ href, Icon, label }) => (
              <a
                key={label}
                href={href}
                aria-label={href}
                className="text-zinc-300 hover:text-zinc-500 transition-colors"
              >
                <Icon size={20} />
              </a>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
}