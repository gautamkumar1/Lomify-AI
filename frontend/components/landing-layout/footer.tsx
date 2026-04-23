'use client';

import Link from 'next/link';

import { Facebook, Linkedin, Twitter } from 'lucide-react';

import { Button } from '@/components/landing-ui/button';
import { LomexAILogo } from '@/Icons/Icons';
import { useLandingLanguage } from '@/context/landingContentContext';

export const Footer = () => {
  const { lang } = useLandingLanguage();
  const isSv = lang === 'sv';

  const navigation = isSv
    ? [
        {
          title: 'Produkt',
          links: [
            { name: 'Hem', href: '/' },
            { name: 'Funktion 1', href: '/#feature1' },
            { name: 'Funktion 3', href: '/#feature3' },
          ],
        },
        {
          title: 'Företaget',
          links: [{ name: 'Om oss', href: '/about' }],
        },
        {
          title: 'Support',
          links: [
            { name: 'FAQ', href: '/faq' },
            { name: 'Kontakt', href: '/contact' },
          ],
        },
        {
          title: 'Tjänst',
          links: [
            { name: 'Användarvillkor', href: '/terms' },
            { name: 'Integritetspolicy', href: '/privacy' },
          ],
        },
      ]
    : [
        {
          title: 'Product',
          links: [
            { name: 'Home', href: '/' },
            { name: 'Feature1', href: '/#feature1' },
            { name: 'Feature3', href: '/#feature3' },
          ],
        },
        {
          title: 'Company',
          links: [{ name: 'About', href: '/about' }],
        },
        {
          title: 'Support',
          links: [
            { name: 'FAQ', href: '/faq' },
            { name: 'Contact', href: '/contact' },
          ],
        },
        {
          title: 'Service',
          links: [
            { name: 'Terms of service', href: '/terms' },
            { name: 'Privacy policy', href: '/privacy' },
          ],
        },
      ];

  const socialLinks = [
    { icon: Facebook, href: 'https://facebook.com' },
    { icon: Twitter, href: 'https://twitter.com' },
    { icon: Linkedin, href: 'https://linkedin.com' },
  ];

  return (
    <footer className="bg-primary text-primary-foreground">
      <div className="bg-primary">
        <div className="border-sand-600 mx-auto flex max-w-[95vw] flex-col items-center border-b py-10 text-center md:py-14 lg:py-20">
          <h2 className="max-w-[800px] text-5xl leading-none font-semibold tracking-tight text-balance lg:text-6xl">
            {isSv ? (
              <>
                Lomex AI börjar nu.{' '}
                <span className="text-sand-600">Framtiden väntar inte.</span>
              </>
            ) : (
              <>
                Lomex AI starts now.{' '}
                <span className="text-sand-600">Your future won&apos;t wait.</span>
              </>
            )}
          </h2>
          <Button asChild variant="secondary" size="lg" className="mt-9">
            <Link href="/register">
              {isSv ? 'Kom igång' : 'Get started'}
            </Link>
          </Button>
        </div>

        <nav className="border-sand-600/50 mx-auto max-w-[95vw] border-b py-6">
          <div className="container flex flex-wrap gap-x-32 gap-y-20 md:justify-end md:gap-y-24 lg:gap-y-32">
            {navigation.map((section) => (
              <div key={section.title}>
                <h3 className="mb-6 font-medium lg:text-lg">{section.title}</h3>
                <ul className="space-y-6">
                  {section.links.map((link) => (
                    <li key={link.name}>
                      <Link
                        href={link.href}
                        className="hover:text-muted-foreground lg:text-lg"
                      >
                        {link.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </nav>

        <div className="container py-8">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <LomexAILogo size={22} />
              <p className="font-medium">
                © {new Date().getFullYear()} Lomex AI.{' '}
                {isSv
                  ? 'Alla rättigheter förbehållna.'
                  : 'All rights reserved.'}
              </p>
            </div>
            <div className="flex items-center gap-6">
              {socialLinks.map((link) => (
                <Link
                  aria-label={link.href}
                  key={link.href}
                  href={link.href}
                  className="hover:text-muted-foreground"
                >
                  <link.icon size={20} />
                </Link>
              ))}
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
};
