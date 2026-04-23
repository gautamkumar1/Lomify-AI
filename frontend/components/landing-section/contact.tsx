'use client';

import React, { useMemo } from 'react';

import Link from 'next/link';

import { Facebook, Linkedin, Twitter } from 'lucide-react';

import { Button } from '../landing-ui/button';
import { Input } from '../landing-ui/input';
import { Label } from '../landing-ui/label';
import { Textarea } from '../landing-ui/textarea';
import { useLandingLanguage } from '@/context/landingContentContext';

export default function Contact() {
  const { lang } = useLandingLanguage();
  const isSv = lang === 'sv';

  const formFields = useMemo(
    () =>
      isSv
        ? [
            {
              label: 'Fullständigt namn',
              name: 'fullName',
              placeholder: 'För- och efternamn',
              type: 'text' as const,
            },
            {
              label: 'Jobb-e-post',
              name: 'email',
              placeholder: 'jag@foretag.se',
              type: 'email' as const,
            },
            {
              label: 'Företagsnamn',
              name: 'company',
              placeholder: 'Företagsnamn',
              type: 'text' as const,
              optional: true,
            },
            {
              label: 'Antal anställda',
              name: 'employees',
              placeholder: 'T.ex. 10–50',
              type: 'text' as const,
              optional: true,
            },
            {
              label: 'Ditt meddelande',
              name: 'message',
              placeholder: 'Skriv ditt meddelande',
              type: 'textarea' as const,
            },
          ]
        : [
            {
              label: 'Full name',
              name: 'fullName',
              placeholder: 'First and last name',
              type: 'text' as const,
            },
            {
              label: 'Work email address',
              name: 'email',
              placeholder: 'me@company.com',
              type: 'email' as const,
            },
            {
              label: 'Company name',
              name: 'company',
              placeholder: 'Company name',
              type: 'text' as const,
              optional: true,
            },
            {
              label: 'Number of employees',
              name: 'employees',
              placeholder: 'e.g. 10–50',
              type: 'text' as const,
              optional: true,
            },
            {
              label: 'Your message',
              name: 'message',
              placeholder: 'Write your message',
              type: 'textarea' as const,
            },
          ],
    [isSv],
  );

  const optionalWord = isSv ? '(valfritt)' : '(optional)';

  return (
    <section className="py-16 md:py-28 lg:py-32">
      <div className="container max-w-4xl">
        <h1 className="text-center text-4xl font-semibold tracking-tight sm:text-5xl">
          {isSv ? 'Kontakta oss' : 'Contact us'}
        </h1>
        <p className="text-muted-foreground mt-4 text-center">
          {isSv
            ? 'Förhoppningsvis når formuläret förbi våra skräppostfilter.'
            : 'Hopefully this form gets through our spam filters.'}
        </p>

        <div className="mt-8 flex max-md:flex-col md:mt-12 md:divide-x lg:mt-20">
          <div className="space-y-10 md:pe-14">
            <div>
              <h2 className="text-lg font-semibold">
                {isSv ? 'Huvudkontor' : 'Corporate office'}
              </h2>
              <p className="text-muted-foreground mt-3 text-lg font-medium tracking-tight">
                1 Carlsberg Close
                <br />
                1260 Hillview, Australia
              </p>
            </div>

            <div>
              <h2 className="text-lg font-semibold">
                {isSv ? 'Mejla oss' : 'Email us'}
              </h2>
              <div className="mt-3 space-y-2">
                <div>
                  <p>{isSv ? 'Karriär' : 'Careers'}</p>
                  <Link
                    href="mailto:careers@streamline.com"
                    className="text-muted-foreground mt-3 text-lg font-medium tracking-tight"
                  >
                    careers@streamline.com
                  </Link>
                </div>
                <div>
                  <p>{isSv ? 'Press' : 'Press'}</p>
                  <Link
                    href="mailto:press@streamline.com"
                    className="text-muted-foreground mt-3 text-lg font-medium tracking-tight"
                  >
                    press@streamline.com
                  </Link>
                </div>
              </div>
            </div>

            <div>
              <h2 className="text-lg font-semibold">
                {isSv ? 'Följ oss' : 'Follow us'}
              </h2>
              <div className="mt-3 flex gap-6">
                <Link
                  href="#"
                  className="text-muted-foreground hover:text-foreground"
                >
                  <Facebook className="size-6" />
                </Link>
                <Link
                  href="#"
                  className="text-muted-foreground hover:text-foreground"
                >
                  <Twitter className="size-6" />
                </Link>
                <Link
                  href="#"
                  className="text-muted-foreground hover:text-foreground"
                >
                  <Linkedin className="size-6" />
                </Link>
              </div>
            </div>
          </div>

          <div className="flex-1 md:ps-8">
            <h2 className="text-lg font-semibold">
              {isSv ? 'Förfrågningar' : 'Inquiries'}
            </h2>
            <form className="mt-5 space-y-5">
              {formFields.map((field) => (
                <div key={field.name} className="flex flex-col gap-2">
                  <Label>
                    {field.label}
                    {'optional' in field && field.optional && (
                      <span className="text-muted-foreground/60">
                        {' '}
                        {optionalWord}
                      </span>
                    )}
                  </Label>
                  {field.type === 'textarea' ? (
                    <Textarea
                      name={field.name}
                      placeholder={field.placeholder}
                      className="min-h-[120px] resize-none"
                    />
                  ) : (
                    <Input
                      type={field.type}
                      name={field.name}
                      placeholder={field.placeholder}
                    />
                  )}
                </div>
              ))}

              <div className="flex justify-end">
                <Button type="submit" size="lg">
                  {isSv ? 'Skicka' : 'Submit'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </section>
  );
}
