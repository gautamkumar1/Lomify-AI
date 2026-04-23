'use client';

import { useMemo, useState } from 'react';

import { Check } from 'lucide-react';

import { Button } from '@/components/landing-ui/button';
import { Card, CardContent, CardHeader } from '@/components/landing-ui/card';
import { Switch } from '@/components/landing-ui/switch';
import { cn } from '@/lib/utils';
import { useLandingLanguage } from '@/context/landingContentContext';

export default function Pricing({
  headerTag = 'h2',
}: {
  headerTag?: 'h1' | 'h2';
}) {
  const [isAnnual, setIsAnnual] = useState(true);
  const { lang } = useLandingLanguage();
  const isSv = lang === 'sv';

  const plans = useMemo(
    () =>
      isSv
        ? [
            {
              name: 'Gratis',
              monthlyPrice: '$0',
              annualPrice: '$0',
              features: [
                'Obegränsat antal medlemmar',
                '2 team',
                '500 ärenden',
                'Integrationer med Slack och GitHub',
              ],
              cta: 'Kom igång',
            },
            {
              name: 'Startup',
              monthlyPrice: '$8',
              annualPrice: '$60',
              monthlyPerUnit: 'per användare/månad',
              annualPerUnit: 'per användare/år',
              features: [
                'Allt i gratisplanen och...',
                'Lomex AI',
                'Obegränsat antal team',
                'Obegränsat antal ärenden och filuppladdningar',
                'Lomex Insights',
                'Adminroller',
              ],
              cta: '7 dagars gratis provperiod',
              popular: true,
            },
            {
              name: 'Enterprise',
              monthlyPrice: '$15',
              annualPrice: '$120',
              monthlyPerUnit: 'per användare/månad',
              annualPerUnit: 'per användare/år',
              features: [
                'Allt i gratisplanen och...',
                'Lomex AI',
                'Obegränsat antal team',
                'Obegränsat antal ärenden och filuppladdningar',
                'Lomex Insights',
                'Adminroller',
              ],
              cta: 'Kom igång',
            },
          ]
        : [
            {
              name: 'Free',
              monthlyPrice: '$0',
              annualPrice: '$0',
              features: [
                'Unlimited members',
                '2 teams',
                '500 issues',
                'Slack and Github integrations',
              ],
              cta: 'Get started',
            },
            {
              name: 'Startup',
              monthlyPrice: '$8',
              annualPrice: '$60',
              monthlyPerUnit: 'per user/month',
              annualPerUnit: 'per user/annum',
              features: [
                'All free plan features and...',
                'Streamline AI',
                'Unlimited teams',
                'Unlimited issues and file uploads',
                'Streamline Insights',
                'Admin roles',
              ],
              cta: '7 day free trial',
              popular: true,
            },
            {
              name: 'Enterprise',
              monthlyPrice: '$15',
              annualPrice: '$120',
              monthlyPerUnit: 'per user/month',
              annualPerUnit: 'per user/annum',
              features: [
                'All free plan features and...',
                'Streamline AI',
                'Unlimited teams',
                'Unlimited issues and file uploads',
                'Streamline Insights',
                'Admin roles',
              ],
              cta: 'Get started',
            },
          ],
    [isSv],
  );

  const title = isSv ? 'Priser' : 'Pricing';
  const subtitle = isSv
    ? 'Använd Lomex gratis med hela teamet. Uppgradera för obegränsade ärenden, utökade säkerhetskontroller och fler funktioner.'
    : 'Use Streamline for free with your whole team. Upgrade to enable unlimited issues, enhanced security controls, and additional features.';
  const billedLabel = isSv ? 'Faktureras årligen' : 'Billed annually';
  const switchAria = isSv ? 'Växla årlig fakturering' : 'Toggle annual billing';

  const headingClass =
    'text-center text-3xl font-semibold tracking-tight sm:text-4xl md:text-5xl lg:text-6xl';

  return (
    <section className="py-16 md:py-28 lg:py-32">
      <div className="container">
        <div className="mx-auto max-w-3xl space-y-4 text-center">
          {headerTag === 'h1' ? (
            <h1 className={headingClass}>{title}</h1>
          ) : (
            <h2 className={headingClass}>{title}</h2>
          )}
          <p className="text-muted-foreground text-lg text-balance">{subtitle}</p>
          <div className="inline-flex items-center gap-2">
            <Switch
              checked={isAnnual}
              onCheckedChange={setIsAnnual}
              aria-label={switchAria}
            />
            <span className="text-sm font-medium">{billedLabel}</span>
          </div>
        </div>

        <div className="mt-8 grid gap-8 sm:grid-cols-2 md:mt-12 lg:mt-20 lg:grid-cols-3">
          {plans.map((plan) => (
            <div
              key={plan.name}
              className={cn(
                'popular' in plan &&
                  plan.popular &&
                  'from-mint/70 to-sand-100 scale-[1.075] rounded-3xl bg-linear-to-b p-3',
              )}
            >
              <Card
                className={cn(
                  'h-full border-none bg-zinc-100 dark:bg-zinc-900',
                  'popular' in plan &&
                    plan.popular &&
                    'bg-background relative ring-2 ring-black',
                )}
              >
                <CardHeader>
                  <h3 className="text-2xl font-semibold">{plan.name}</h3>
                  <div className="mt-2">
                    <p className="text-muted-foreground text-lg font-medium">
                      {isAnnual ? plan.annualPrice : plan.monthlyPrice}
                      {'monthlyPerUnit' in plan &&
                      plan.monthlyPerUnit &&
                      plan.annualPerUnit
                        ? ` ${isAnnual ? plan.annualPerUnit : plan.monthlyPerUnit}`
                        : ''}
                    </p>
                  </div>
                </CardHeader>
                <CardContent className="flex flex-col space-y-6">
                  <Button
                    variant={
                      'popular' in plan && plan.popular ? 'default' : 'outline'
                    }
                    size="lg"
                  >
                    {plan.cta}
                  </Button>

                  <div className="space-y-4">
                    {plan.features.map((feature) => (
                      <div key={feature} className="flex items-center gap-3">
                        <Check className="size-4 shrink-0" />
                        <span className="text-muted-foreground text-sm">
                          {feature}
                        </span>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
