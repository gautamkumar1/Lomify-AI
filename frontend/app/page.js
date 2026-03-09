// // import { redirect } from 'next/navigation'
//  export default function Home() { redirect('/chat') }
// 'use client';

// import Header from "@/components/Header";
// import HeroSection from "@/components/HeroSection";
// import LogoMarquee from "@/components/ProductLogo";
// import Feature1Section from "@/components/FeatureA";
// import { useState, useEffect, useRef } from "react";
// import Feature2Section from "@/components/FeatureB";
// import Feature3Section from "@/components/FeatureC";
// import TestimonialsSection from "@/components/testimonial";
// import PricingSection from "@/components/pricing";
// import Footer from "@/components/Footer";
// import FAQSection from "@/components/FaQ";

// // ─── Translations ───────────────────────────────────────────────
// const T = {
//   en: {
//     nav: { product: "Product", about: "About us", pricing: "Pricing", faq: "FAQ", contact: "Contact", login: "Login" },
//     hero: {
//       badge: "LomexAI raises $12M from Roba Ventures",
//       h1a: "Strategy guides",
//       h1b: "product",
//       sub: "LomexAI is the fit-for-purpose AI advisor for planning and building modern software products — with enterprise-grade RAG at its core.",
//       cta: "Get started free",
//       ctaSub: "No credit card required",
//     },
//     logos: "Powering the world's best product teams. From next-gen startups to established enterprises.",
//     features: {
//       tag: "Features",
//       h2: "Tailor made for post-modern product teams",
//       sub: "LomexAI is built on the habits that make the best product teams successful: staying focused, moving quickly, and always aiming for high-quality work.",
//       items: [
//         { title: "Tailored workflows", body: "Track progress across custom issue flows for your team." },
//         { title: "Milestones", body: "Break projects down into concrete phases." },
//         { title: "Cross-team projects", body: "Collaborate across teams and departments." },
//         { title: "Progress insights", body: "Track scope, velocity, and progress over time." },
//       ],
//     },
//     stats: [
//       { value: "100%", label: "More bugs", note: "*vs Jira" },
//       { value: "121%", label: "More notifications", note: "*vs Jira" },
//       { value: "2×", label: "More chaotic", note: "*vs Jira" },
//     ],
//     resource: {
//       tag: "Platform",
//       h2: "LomexAI your resource allocation and execution",
//       sub: "LomexAI is built on the habits that make the best product teams successful: staying focused, moving quickly, and always aiming for high-quality work.",
//       items: [
//         { title: "Reusable templates", body: "Draft lightning-fast documents with Smart Instructions and Templates." },
//         { title: "Simplify your stack", body: "No more Confluence, SharePoint, or Microsoft Word." },
//         { title: "Access controls", body: "Secure your data with enterprise-grade permissions." },
//         { title: "Task chat", body: "Contextual discussions right on the task." },
//         { title: "Cycle analysis", body: "Gain insights into your development cycles." },
//       ],
//     },
//     testimonials: {
//       tag: "Testimonials",
//       h2: "Trusted by product builders",
//       sub: "LomexAI is built on the habits that make the best product teams successful.",
//       items: [
//         { quote: "Thanks to LomexAI, we're finding insights we never would have found otherwise.", name: "Amy Chase", role: "PM · Mercury Finance" },
//         { quote: "Founder Mode is hard enough without having a really nice project management app.", name: "Victoria Smith", role: "Co-founder · Mercury Finance" },
//         { quote: "I was able to replace 80% of manual reporting with LomexAI, freeing time for strategy.", name: "Jonas Kotara", role: "Lead Engineer · Mercury Finance" },
//         { quote: "The RAG-powered advisor surfaces context we'd otherwise spend hours finding manually.", name: "Henry Vargas", role: "CTO · Mercury Finance" },
//       ],
//     },
//     pricing: {
//       tag: "Pricing",
//       h2: "Simple, transparent pricing",
//       sub: "Use LomexAI for free with your whole team. Upgrade to enable unlimited issues, enhanced security, and additional features.",
//       annual: "Billed annually",
//       plans: [
//         {
//           name: "Free", price: "$0", note: "Forever free", cta: "Get started",
//           features: ["Unlimited members", "2 teams", "500 issues", "Slack & Github integrations"],
//         },
//         {
//           name: "Startup", price: "$60", note: "per user / year", cta: "Start free trial", highlighted: true,
//           features: ["7-day free trial", "LomexAI AI", "Unlimited teams", "Unlimited issues & uploads", "LomexAI Insights", "Admin roles"],
//         },
//         {
//           name: "Enterprise", price: "$120", note: "per user / year", cta: "Contact sales",
//           features: ["Everything in Startup", "SSO / SAML", "Custom data residency", "Dedicated support", "SLA guarantee"],
//         },
//       ],
//     },
//     faq: {
//       tag: "FAQ",
//       h2: "Frequently asked questions",
//       items: [
//         { q: "What is LomexAI?", a: "LomexAI is an enterprise RAG-powered AI business advisor that helps product teams plan, track, and execute their work with AI-guided insights." },
//         { q: "How is LomexAI different from Linear and Jira?", a: "LomexAI combines project management with a retrieval-augmented AI layer, so your team always gets context-aware answers grounded in your actual documents and data." },
//         { q: "Is my data secure?", a: "Yes. Data is stored in Azure Sweden Central, encrypted with AES-256 at rest and TLS 1.3 in transit. We are fully GDPR compliant and your data is never used for model training." },
//         { q: "Can I try it for free?", a: "Absolutely. The Free plan is free forever with no credit card required. Startup plans include a 7-day free trial." },
//         { q: "What languages does LomexAI support?", a: "The platform currently supports English and Swedish, with more languages on the roadmap." },
//       ],
//     },
//     cta: {
//       h2: "LomexAI starts now.",
//       sub: "Your future won't wait.",
//       btn: "Get started — 7 days free",
//     },
//     footer: {
//       product: "Product", company: "Company", support: "Support", service: "Service",
//       links: {
//         product: ["Home", "Features", "Platform", "Insights"],
//         company: ["About", "Pricing"],
//         support: ["FAQ", "Contact"],
//         service: ["Terms of service", "Privacy policy"],
//       },
//       copy: "© 2026 LomexAI",
//     },
//   },
//   sv: {
//     nav: { product: "Produkt", about: "Om oss", pricing: "Priser", faq: "Vanliga frågor", contact: "Kontakt", login: "Logga in" },
//     hero: {
//       badge: "LomexAI tar in $12M från Roba Ventures",
//       h1a: "Strategi styr",
//       h1b: "produkten",
//       sub: "LomexAI är det ändamålsenliga AI-verktyget för att planera och bygga moderna mjukvaruprodukter — med enterprise-RAG i kärnan.",
//       cta: "Kom igång gratis",
//       ctaSub: "Inget kreditkort behövs",
//     },
//     logos: "Driver världens bästa produktteam. Från nästa generations startups till etablerade företag.",
//     features: {
//       tag: "Funktioner",
//       h2: "Skräddarsytt för moderna produktteam",
//       sub: "LomexAI är byggt på vanor som gör de bästa produktteamen framgångsrika: fokusera, röra sig snabbt och alltid sträva efter hög kvalitet.",
//       items: [
//         { title: "Anpassade arbetsflöden", body: "Spåra framsteg i anpassade flöden för ditt team." },
//         { title: "Milstolpar", body: "Dela upp projekt i konkreta faser." },
//         { title: "Tvärtteamsprojekt", body: "Samarbeta över team och avdelningar." },
//         { title: "Framstegsinsikter", body: "Spåra omfattning, hastighet och framsteg över tid." },
//       ],
//     },
//     stats: [
//       { value: "100%", label: "Fler buggar", note: "*vs Jira" },
//       { value: "121%", label: "Fler notiser", note: "*vs Jira" },
//       { value: "2×", label: "Mer kaotiskt", note: "*vs Jira" },
//     ],
//     resource: {
//       tag: "Plattform",
//       h2: "LomexAI din resursallokering och exekvering",
//       sub: "LomexAI är byggt på vanor som gör de bästa produktteamen framgångsrika: fokusera, röra sig snabbt och alltid sträva efter hög kvalitet.",
//       items: [
//         { title: "Återanvändbara mallar", body: "Skriv dokument blixtsnabbt med smarta instruktioner och mallar." },
//         { title: "Förenkla din stack", body: "Inget mer Confluence, SharePoint eller Microsoft Word." },
//         { title: "Åtkomstkontroller", body: "Säkra din data med behörigheter i enterprise-klass." },
//         { title: "Uppgiftschat", body: "Kontextuella diskussioner direkt på uppgiften." },
//         { title: "Cykelanalys", body: "Få insikter om dina utvecklingscykler." },
//       ],
//     },
//     testimonials: {
//       tag: "Omdömen",
//       h2: "Betrodd av produktbyggare",
//       sub: "LomexAI är byggt på vanor som gör de bästa produktteamen framgångsrika.",
//       items: [
//         { quote: "Tack vare LomexAI hittar vi insikter vi aldrig annars skulle ha hittat.", name: "Amy Chase", role: "PM · Mercury Finance" },
//         { quote: "Grundarläget är redan tillräckligt svårt utan att ha en snygg projekthanteringsapp.", name: "Victoria Smith", role: "Medgrundare · Mercury Finance" },
//         { quote: "Jag ersatte 80% av manuell rapportering med LomexAI och frigör tid för strategi.", name: "Jonas Kotara", role: "Ledande ingenjör · Mercury Finance" },
//         { quote: "Den RAG-drivna rådgivaren lyfter fram kontext vi annars skulle ägna timmar åt att hitta.", name: "Henry Vargas", role: "CTO · Mercury Finance" },
//       ],
//     },
//     pricing: {
//       tag: "Priser",
//       h2: "Enkla, transparenta priser",
//       sub: "Använd LomexAI gratis med hela teamet. Uppgradera för obegränsade ärenden, förbättrad säkerhet och fler funktioner.",
//       annual: "Faktureras årsvis",
//       plans: [
//         {
//           name: "Gratis", price: "$0", note: "Alltid gratis", cta: "Kom igång",
//           features: ["Obegränsade medlemmar", "2 team", "500 ärenden", "Slack & Github-integrationer"],
//         },
//         {
//           name: "Startup", price: "$60", note: "per användare / år", cta: "Starta gratis provperiod", highlighted: true,
//           features: ["7 dagars provperiod", "LomexAI AI", "Obegränsade team", "Obegränsade ärenden & uppladdningar", "LomexAI Insights", "Adminroller"],
//         },
//         {
//           name: "Enterprise", price: "$120", note: "per användare / år", cta: "Kontakta sälj",
//           features: ["Allt i Startup", "SSO / SAML", "Anpassad dataplats", "Dedikerad support", "SLA-garanti"],
//         },
//       ],
//     },
//     faq: {
//       tag: "FAQ",
//       h2: "Vanliga frågor",
//       items: [
//         { q: "Vad är LomexAI?", a: "LomexAI är en enterprise RAG-driven AI-affärsrådgivare som hjälper produktteam att planera, spåra och genomföra sitt arbete med AI-guidade insikter." },
//         { q: "Hur skiljer sig LomexAI från Linear och Jira?", a: "LomexAI kombinerar projekthantering med ett RAG-lager, så ditt team alltid får kontextmedvetna svar baserade på era faktiska dokument och data." },
//         { q: "Är min data säker?", a: "Ja. Data lagras i Azure Sweden Central, krypteras med AES-256 i vila och TLS 1.3 i transit. Vi är fullt GDPR-kompatibla och din data används aldrig för modellträning." },
//         { q: "Kan jag prova det gratis?", a: "Absolut. Gratisplanen är gratis för alltid utan kreditkort. Startup-planer inkluderar 7 dagars provperiod." },
//         { q: "Vilka språk stöder LomexAI?", a: "Plattformen stöder för närvarande engelska och svenska, med fler språk på väg." },
//       ],
//     },
//     cta: {
//       h2: "LomexAI börjar nu.",
//       sub: "Din framtid väntar inte.",
//       btn: "Kom igång — 7 dagar gratis",
//     },
//     footer: {
//       product: "Produkt", company: "Företag", support: "Support", service: "Tjänst",
//       links: {
//         product: ["Hem", "Funktioner", "Plattform", "Insikter"],
//         company: ["Om oss", "Priser"],
//         support: ["Vanliga frågor", "Kontakt"],
//         service: ["Användarvillkor", "Integritetspolicy"],
//       },
//       copy: "© 2026 LomexAI",
//     },
//   },
// };

// export default function LandingPage() {
//   const [lang, setLang] = useState("en");
//   const [menuOpen, setMenuOpen] = useState(false);
//   const [scrolled, setScrolled] = useState(false);
//   const t = T[lang];

//   useEffect(() => {
//     const handler = () => setScrolled(window.scrollY > 20);
//     window.addEventListener("scroll", handler);
//     return () => window.removeEventListener("scroll", handler);
//   }, []);

//   return (
// <div className="bg-sand-100 text-zinc-900 overflow-x-hidden font-sans">      
//   <Header t={t}/>
//       <HeroSection/>

//       <LogoMarquee/>  
//       <Feature1Section/>
//       <Feature2Section/>
//       <Feature3Section/>
//       <TestimonialsSection/>
//       <PricingSection/>
//       <FAQSection/>
//       <Footer/>
//     </div>
//   );
// }
import { redirect } from 'next/navigation'
export default function Home() {
  redirect('/login')
}