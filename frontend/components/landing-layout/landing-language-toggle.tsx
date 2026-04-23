'use client';

import { useLandingLanguage } from '@/context/landingContentContext';
import { Button } from '@/components/landing-ui/button';
import { cn } from '@/lib/utils';

export function LandingLanguageToggle() {
  const { lang, setLang } = useLandingLanguage();

  return (
    <div
      className="flex rounded-md border border-input p-0.5"
      role="group"
      aria-label={lang === 'sv' ? 'Språk' : 'Language'}
    >
      <Button
        type="button"
        variant={lang === 'en' ? 'secondary' : 'ghost'}
        size="sm"
        className={cn('h-8 min-w-[2.25rem] px-2 text-xs font-medium')}
        onClick={() => setLang('en')}
        aria-pressed={lang === 'en'}
      >
        EN
      </Button>
      <Button
        type="button"
        variant={lang === 'sv' ? 'secondary' : 'ghost'}
        size="sm"
        className={cn('h-8 min-w-[2.25rem] px-2 text-xs font-medium')}
        onClick={() => setLang('sv')}
        aria-pressed={lang === 'sv'}
      >
        SV
      </Button>
    </div>
  );
}
