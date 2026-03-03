'use client';
import { useEffect, useState } from "react"
import { ChevronDown, ChevronRight, Sun, Moon, Globe } from "lucide-react"
import Image from "next/image"

export default function Header({ t }) {
  const [scrolled, setScrolled] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [productOpen, setProductOpen] = useState(false)
  const [lang, setLang] = useState("en")
  const [dark, setDark] = useState(false)

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 10)
    window.addEventListener("scroll", handleScroll)
    return () => window.removeEventListener("scroll", handleScroll)
  }, [])

  useEffect(() => {
    if (dark) {
      document.documentElement.classList.add("dark")
    } else {
      document.documentElement.classList.remove("dark")
    }
  }, [dark])

  const navLinks = ["about", "pricing", "faq", "contact"]

  return (
    <>
      {/* HEADER */}
      <header
        className={`fixed top-0 left-0 right-0 z-50 transition-all duration-[250ms] ease-[ease]`}
      >
        <div className="mx-auto px-6 h-[60px] flex items-center justify-between">

<img
  src="https://lomex-ai-app.vercel.app/logo.svg"
  alt="Logo"
  width={40}
  height={40}
  className="h-10 w-auto"
/>
          <nav className="hidden lg:flex items-center gap-8 relative">
            <div className="relative group">
              <button className="flex items-center gap-1 text-sm font-medium text-zinc-500 dark:text-zinc-300 hover:text-zinc-900 dark:hover:text-white transition-colors duration-150">
                {t?.nav?.product ?? "Product"}
                <ChevronDown className="w-3 h-3 relative top-px ml-1 transition duration-300 group-data-[state=open]:rotate-180 group-hover:rotate-180" />
              </button>

              {/* Dropdown */}
              <div className="absolute top-full left-0 mt-3 w-64 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl shadow-lg opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200">
                <div className="p-4 space-y-3">
                  {[
                    { key: "feature1", desc: "Built for high-performing teams" },
                    { key: "feature2", desc: "Smarter execution workflows" },
                    { key: "feature3", desc: "Faster feature development" },
                  ].map(({ key, desc }) => (
                    <a
                      key={key}
                      href={`#${key}`}
                      className="flex items-start gap-3 hover:bg-zinc-50 dark:hover:bg-zinc-800 p-2 rounded-md"
                    >
                      <div>
                        <div className="font-medium text-sm text-zinc-900 dark:text-white capitalize">{key}</div>
                        <p className="text-sm text-zinc-500 dark:text-zinc-400">{desc}</p>
                      </div>
                    </a>
                  ))}
                </div>
              </div>
            </div>

            {navLinks.map((k) => (
              <a
                key={k}
                href={`#${k}`}
                className="text-sm font-medium text-zinc-500 dark:text-zinc-300 hover:text-zinc-900 dark:hover:text-white transition-colors duration-150 capitalize"
              >
                {t?.nav?.[k] ?? k}
              </a>
            ))}
          </nav>

          {/* Right Controls */}
          <div className="flex items-center gap-2.5">
            <button
              onClick={() => setLang(l => l === "en" ? "sv" : "en")}
              className="text-xs font-semibold px-[10px] py-[5px] rounded-lg border border-zinc-200  bg-white dark:bg-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-700 text-zinc-500 dark:text-zinc-300 transition-colors tracking-[0.02em] cursor-pointer"
            >
              <Globe />
            </button>

            {/* Theme Toggle */}
            <button
              onClick={() => setDark(d => !d)}
              className="inline-flex items-center justify-center size-9 rounded-sm border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-700 transition-colors"
            >
              <Sun className="size-4 scale-100 rotate-0 transition-all dark:scale-0 dark:-rotate-90" />
              <Moon className="absolute size-4 scale-0 rotate-90 transition-all dark:scale-100 dark:rotate-0" />
              <span className="sr-only">Toggle theme</span>
            </button>

            {/* Login — Desktop */}
            <a
              href="https://lomex-ai-app.vercel.app"
              target="_blank"
              rel="noopener noreferrer"
              className="hidden lg:inline-flex items-center justify-center text-[13px] font-semibold px-4 py-[7px] rounded-[9px] bg-zinc-900 text-white hover:bg-zinc-800 transition-colors duration-150"
            >
              {t?.nav?.login ?? "Login"}
            </a>

            {/* Mobile Hamburger */}
            <button
              onClick={() => setMobileOpen(o => !o)}
              className="text-zinc-500 dark:text-zinc-300 relative flex size-8 lg:hidden items-center justify-center"
              aria-label="Open main menu"
            >
              <div className="absolute block w-[18px]">
                <span className={`absolute block h-0.5 w-full rounded-full bg-current transition duration-500 ease-in-out ${mobileOpen ? "rotate-45" : "-translate-y-1.5"}`} />
                <span className={`absolute block h-0.5 w-full rounded-full bg-current transition duration-500 ease-in-out ${mobileOpen ? "opacity-0" : ""}`} />
                <span className={`absolute block h-0.5 w-full rounded-full bg-current transition duration-500 ease-in-out ${mobileOpen ? "-rotate-45" : "translate-y-1.5"}`} />
              </div>
            </button>
          </div>
        </div>
      </header>

      <div
        className={`fixed inset-0 top-[60px] z-40 bg-white dark:bg-zinc-900 flex flex-col transition-all duration-300 ease-in-out lg:hidden
          ${mobileOpen ? "visible translate-x-0 opacity-100" : "invisible translate-x-full opacity-0"}`}
      >
        <div className="container px-6 mt-8 space-y-2">

          {/* Login */}
          <a
            href="https://lomex-ai-app.vercel.app"
            target="_blank"
            rel="noopener noreferrer"
            className="block w-full"
          >
            <button className="inline-flex items-center justify-center w-full h-8 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-xs font-semibold hover:bg-zinc-50 dark:hover:bg-zinc-700 transition-colors px-3">
              {t?.nav?.login ?? "Login"}
            </button>
          </a>

          {/* Theme + Language row */}
          <div className="flex items-center gap-4 px-2 pt-1">
            <button
              onClick={() => setDark(d => !d)}
              className="inline-flex items-center justify-center size-9 rounded-sm border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 hover:bg-zinc-50 transition-colors"
            >
              <Sun className="size-4 scale-100 rotate-0 transition-all dark:scale-0 dark:-rotate-90" />
              <Moon className="absolute size-4 scale-0 rotate-90 transition-all dark:scale-100 dark:rotate-0" />
              <span className="sr-only">Toggle theme</span>
            </button>
            <button
              onClick={() => setLang(l => l === "en" ? "sv" : "en")}
              className="inline-flex items-center justify-center size-9 rounded-sm border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 hover:bg-zinc-50 transition-colors"
            >
              <Globe className="h-[1.2rem] w-[1.2rem]" />
              <span className="sr-only">Toggle language</span>
            </button>
          </div>
        </div>

        {/* Mobile Nav Links */}
        <nav className="container px-6 mt-3 flex flex-1 flex-col gap-6">

          {/* Product Accordion */}
          <div>
            <button
              onClick={() => setProductOpen(p => !p)}
              className="flex w-full items-center justify-between text-lg tracking-[-0.36px] text-zinc-900 dark:text-white"
              aria-label="Product menu"
              aria-expanded={productOpen}
            >
              {t?.nav?.product ?? "Product"}
              <ChevronRight className={`h-4 w-4 transition-transform ${productOpen ? "rotate-90" : ""}`} aria-hidden="true" />
            </button>

            <div className={`ml-4 space-y-3 overflow-hidden transition-all duration-300 ${productOpen ? "max-h-96 opacity-100 mt-3" : "max-h-0 opacity-0"}`}>
              {[
                { key: "feature1", desc: "LomexAI is built on the habits that make the best product teams successful" },
                { key: "feature2", desc: "LomexAI your resource allocation and execution" },
                { key: "feature3", desc: "LomexAI your feature development" },
              ].map(({ key, desc }) => (
                <a
                  key={key}
                  href={`#${key}`}
                  onClick={() => setMobileOpen(false)}
                  className="hover:bg-zinc-100 dark:hover:bg-zinc-800 flex items-start gap-3 rounded-md p-2"
                >
                  <div>
                    <div className="font-medium text-zinc-900 dark:text-white capitalize">{key}</div>
                    <p className="text-sm text-zinc-500 dark:text-zinc-400">{desc}</p>
                  </div>
                </a>
              ))}
            </div>
          </div>

          {navLinks.map((k) => (
            <a
              key={k}
              href={`#${k}`}
              onClick={() => setMobileOpen(false)}
              className="text-lg tracking-[-0.36px] text-zinc-900 dark:text-white capitalize"
            >
              {t?.nav?.[k] ?? k}
            </a>
          ))}
        </nav>
      </div>

      {/* Spacer */}
      <div className="h-[60px]" />
    </>
  )
}