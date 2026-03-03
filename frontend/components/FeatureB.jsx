'use client';

const BASE = "https://lomex-ai-landingpage.vercel.app";

const cards = [
  {
    id: "reusable",
    title: "Reusable templates.",
    desc: "Write lightning-fast documents with our smart instructions and templates.",
    img: `${BASE}/images/homepage/resource-allocation/cycle-37.webp`,
    alt: "Cycle 37 graph showing Scope, Started, and Completed metrics",
    imgClass: "object-cover object-left-top lg:translate-x-20 translate-x-6 md:translate-x-10",
    fadeClass: "bg-gradient-to-r from-transparent via-transparent to-white",
    col: "md:col-span-3 md:row-span-3",
  },
  {
    id: "simplify",
    title: "Simplify your stack.",
    desc: "No more Confluence, SharePoint, or Microsoft Word.",
    img: `${BASE}/images/homepage/resource-allocation/triage.webp`,
    alt: "Triage interface showing issue management options",
    imgClass: "object-cover object-left-top lg:translate-x-20 translate-x-6 md:translate-x-10",
    fadeClass: "bg-gradient-to-r from-transparent via-transparent to-white",
    fadeExtra: "bg-gradient-to-b from-transparent via-transparent to-white",
    col: "md:col-span-3 md:row-span-3 md:col-start-4",
  },
  {
    id: "access",
    title: "Access controls.",
    desc: "Secure your data with enterprise-level permissions.",
    img: `${BASE}/images/homepage/resource-allocation/access-controls.webp`,
    alt: "Access controls interface showing People, Compliance, and Security options",
    imgClass: "object-cover translate-x-6 md:translate-x-10 pb-6 object-left-bottom",
    fadeClass: "bg-gradient-to-r from-transparent via-transparent to-white",
    fadeExtra: "bg-gradient-to-t from-transparent via-transparent to-white",
    col: "md:col-span-2 md:row-span-2 md:row-start-4",
  },
  {
    id: "chat",
    title: "Task chat.",
    desc: "Contextual discussions directly on the task.",
    img: `${BASE}/images/homepage/resource-allocation/task-chat.webp`,
    alt: "Task chat interface showing a conversation",
    imgClass: "object-left-top px-6 mt-4 object-contain",
    col: "md:col-span-2 md:row-span-2 md:col-start-3 md:row-start-4",
  },
  {
    id: "cycle",
    title: "Cycle analysis.",
    desc: "Get insights into your development cycles.",
    img: `${BASE}/images/homepage/resource-allocation/cycle-analysis.webp`,
    alt: "Cycle analysis showing backlog priorities and statistics",
    imgClass: "pb-6 object-center object-contain",
    col: "md:col-span-2 md:row-span-2 md:col-start-5 md:row-start-4",
  },
];

export default function Feature2Section() {
  return (
    <section id="feature2" className="bg-stone-100 py-16 md:py-28 lg:py-32">
      <div className="max-w-7xl mx-auto px-6">

        {/* Heading */}
        <h2 className="text-center text-3xl font-semibold tracking-tight text-balance sm:text-4xl md:text-5xl lg:text-6xl text-zinc-900">
          LomexAI your resource allocation and execution
        </h2>

        {/* Bento grid */}
        <div className="mt-8 grid grid-cols-1 gap-4 md:mt-12 md:grid-cols-6 md:grid-rows-5 lg:mt-20">
          {cards.map(({ id, title, desc, img, alt, imgClass, fadeClass, fadeExtra, col }) => (
            <div
              key={id}
              className={`bg-white rounded-xl relative flex flex-col overflow-hidden max-md:min-h-[400px] ${col}`}
            >
              {/* Card header */}
              <div className="flex flex-col space-y-1.5 p-6 mb-2">
                <h3 className="inline leading-tight font-semibold text-balance text-zinc-900 text-lg">
                  {title}{" "}
                  <span className="text-zinc-500 font-medium">{desc}</span>
                </h3>
              </div>

              {/* Image area */}
              <div className="relative min-h-40 flex-1 overflow-hidden p-0 lg:min-h-48">
                {/* Fade overlays */}
                {fadeClass && (
                  <div className={`absolute inset-0 z-10 ${fadeClass}`} />
                )}
                {fadeExtra && (
                  <div className={`absolute inset-0 z-10 ${fadeExtra}`} />
                )}
                <img
                  alt={alt}
                  src={img}
                  loading="lazy"
                  decoding="async"
                  className={`absolute inset-0 h-full w-full ${imgClass}`}
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}