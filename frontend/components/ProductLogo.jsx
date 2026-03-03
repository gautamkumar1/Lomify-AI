'use client';

const logos = [
  { name: "Mercury",    href: "https://mercury.com",    src: "https://lomex-ai-landingpage.vercel.app/images/logos/mercury.svg",    width: 143, height: 26  },
  { name: "Watershed",  href: "https://watershed.com",  src: "https://lomex-ai-landingpage.vercel.app/images/logos/watershed.svg",  width: 154, height: 31  },
  { name: "Retool",     href: "https://retool.com",     src: "https://lomex-ai-landingpage.vercel.app/images/logos/retool.svg",     width: 113, height: 22  },
  { name: "Descript",   href: "https://descript.com",   src: "https://lomex-ai-landingpage.vercel.app/images/logos/descript.svg",   width: 112, height: 27  },
  { name: "Perplexity", href: "https://perplexity.ai",  src: "https://lomex-ai-landingpage.vercel.app/images/logos/perplexity.svg", width: 141, height: 32  },
  { name: "Monzo",      href: "https://monzo.com",      src: "https://lomex-ai-landingpage.vercel.app/images/logos/monzo.svg",      width: 104, height: 18  },
  { name: "Ramp",       href: "https://ramp.com",       src: "https://lomex-ai-landingpage.vercel.app/images/logos/ramp.svg",       width: 105, height: 28  },
  { name: "Raycast",    href: "https://raycast.com",    src: "https://lomex-ai-landingpage.vercel.app/images/logos/raycast.svg",    width: 128, height: 33  },
  { name: "Arc",        href: "https://arc.com",        src: "https://lomex-ai-landingpage.vercel.app/images/logos/arc.svg",        width: 90,  height: 28  },
];

const LogoTrack = () => (
  <div className="animate-marquee flex shrink-0 items-center gap-12">
    {logos.map(({ name, href, src, width, height }) => (
      <a key={name} href={href} target="_blank" rel="noopener noreferrer" className="p-6">
        <img
          alt={name}
          src={src}
          width={width}
          height={height}
          loading="lazy"
          decoding="async"
          className="object-contain transition-opacity hover:opacity-70"
        />
      </a>
    ))}
  </div>
);

export default function LogoMarquee() {
  return (
    <section className="bg-stone-100 overflow-hidden py-12 md:py-20 lg:py-24">

      {/* Heading */}
      <div className="max-w-7xl mx-auto px-6 text-center">
        <h2 className="text-xl font-semibold tracking-tight text-balance lg:text-3xl text-zinc-900">
          Powering the world&apos;s best product teams.
          <br />
          <span className="text-zinc-500">From next-gen startups to established enterprises.</span>
        </h2>
      </div>

      {/* Marquee */}
      <div className="relative mt-10 overflow-hidden">
        {/* Left fade */}
        <div className="pointer-events-none absolute left-0 top-0 z-10 h-full w-24 bg-gradient-to-r from-stone-100 to-transparent" />
        {/* Right fade */}
        <div className="pointer-events-none absolute right-0 top-0 z-10 h-full w-24 bg-gradient-to-l from-stone-100 to-transparent" />

        <div className="flex w-full">
          <LogoTrack />
          <LogoTrack />
        </div>
      </div>

      <style>{`
        @keyframes marquee {
          0%   { transform: translateX(0); }
          100% { transform: translateX(-100%); }
        }
        .animate-marquee {
          animation: marquee 28s linear infinite;
        }
        .animate-marquee:hover {
          animation-play-state: paused;
        }
      `}</style>
    </section>
  );
}