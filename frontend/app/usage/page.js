'use client'

import { useContext, useMemo } from 'react'
import Cookies from 'js-cookie'
import { useTranslation } from 'react-i18next'
import { motion } from 'framer-motion'
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Tooltip,
  Legend,
} from 'chart.js'
import { Bar } from 'react-chartjs-2'
import { MessageSquare, Gauge, CalendarDays } from 'lucide-react'
import AppShell from '@/components/layout/AppShell'
import { PageWrapper, itemVariants } from '@/components/ui/page-wrapper'
import { PageScrollLayout } from '@/components/ui/page-scroll-layout'
import { LumaSpin } from '@/components/ui/luma-spin'
import { useGetMyUsageQuery } from '@/lib/ApiSlice'
import { ThemeContext } from '@/context/themeContext'

ChartJS.register(CategoryScale, LinearScale, BarElement, Tooltip, Legend)

const ORANGE = '#ea580c'
const ORANGE_DIM = 'rgba(234, 88, 12, 0.2)'

function useChartTheme() {
  const ctx = useContext(ThemeContext)
  const dark = ctx?.theme === 'dark'
  return {
    dark,
    text: dark ? '#a1a1aa' : '#52525b',
    textStrong: dark ? '#f4f4f5' : '#18181b',
    grid: dark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)',
    border: dark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)',
  }
}

function formatBudgetK(n) {
  const x = Number(n) || 0
  if (x >= 1_000_000) return `${(x / 1_000_000).toFixed(1)}M`
  if (x >= 1000) return `${(x / 1000).toFixed(1)}K`
  return String(x)
}

function formatInt(n) {
  return Number(n || 0).toLocaleString()
}

/** Last 30 calendar days (UTC) as YYYY-MM-DD keys aligned with server DATE(). */
function buildLast30DaysMap(dailyMessages) {
  const map = new Map((dailyMessages || []).map((d) => [d.date, d.count]))
  const labels = []
  const values = []
  const now = new Date()
  for (let i = 29; i >= 0; i--) {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - i))
    const key = d.toISOString().slice(0, 10)
    labels.push(key)
    values.push(map.get(key) ?? 0)
  }
  return { labels, values }
}

function formatResetDate(ymd, locale) {
  if (!ymd || typeof ymd !== 'string') return '—'
  const [y, m, day] = ymd.split('-').map(Number)
  if (!y || !m || !day) return ymd
  const d = new Date(Date.UTC(y, m - 1, day, 12, 0, 0))
  return d.toLocaleDateString(locale, { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' })
}

function ActivityChart({ dailyMessages, t }) {
  const theme = useChartTheme()
  const { labels, values } = useMemo(() => buildLast30DaysMap(dailyMessages), [dailyMessages])

  const shortLabels = useMemo(
    () =>
      labels.map((k) => {
        const [, mo, da] = k.split('-')
        return `${mo}/${da}`
      }),
    [labels]
  )

  const data = useMemo(
    () => ({
      labels: shortLabels,
      datasets: [
        {
          label: t('chartDatasetMessages'),
          data: values,
          backgroundColor: ORANGE_DIM,
          borderColor: ORANGE,
          borderWidth: 1.5,
          borderRadius: 6,
          maxBarThickness: 16,
        },
      ],
    }),
    [shortLabels, values, t]
  )

  const options = useMemo(
    () => ({
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          display: true,
          position: 'bottom',
          labels: { color: theme.text, font: { size: 11 }, padding: 12 },
        },
        tooltip: {
          backgroundColor: theme.dark ? '#27272a' : '#ffffff',
          titleColor: theme.textStrong,
          bodyColor: theme.text,
          borderColor: theme.border,
          borderWidth: 1,
        },
      },
      scales: {
        x: {
          grid: { color: theme.grid },
          ticks: { color: theme.text, maxRotation: 45, minRotation: 0, font: { size: 10 } },
        },
        y: {
          beginAtZero: true,
          grid: { color: theme.grid },
          ticks: { color: theme.text, precision: 0 },
        },
      },
    }),
    [theme]
  )

  return (
    <div className="h-[240px] w-full">
      <Bar data={data} options={options} />
    </div>
  )
}

function UsageCard({ label, value, icon: Icon }) {
  return (
    <motion.div
      variants={itemVariants}
      className="bg-white dark:bg-zinc-900/50 border border-zinc-200/80 dark:border-zinc-800/60 rounded-xl p-5 shadow-sm"
    >
      <div className="flex items-start justify-between mb-2">
        <p className="text-[12px] font-medium text-zinc-500 dark:text-zinc-400">{label}</p>
        <div className="w-9 h-9 rounded-xl bg-orange-50 dark:bg-orange-950/25 flex items-center justify-center border border-orange-100/80 dark:border-orange-900/30">
          <Icon className="w-4 h-4 text-orange-600 dark:text-orange-400" strokeWidth={1.8} />
        </div>
      </div>
      <p className="text-2xl font-bold text-zinc-900 dark:text-zinc-100 tracking-tight tabular-nums">{value}</p>
    </motion.div>
  )
}

export default function UsagePage() {
  const { t, i18n } = useTranslation()
  const accessToken = Cookies.get('access_token')
  const locale = i18n.language === 'sv' ? 'sv-SE' : 'en-US'

  const { data, isLoading, isError } = useGetMyUsageQuery(undefined, { skip: !accessToken })

  const pct = useMemo(() => {
    if (!data || !data.token_budget_limit) return 0
    return Math.min(100, (data.token_budget_used / data.token_budget_limit) * 100)
  }, [data])

  const highUsage = pct > 90

  const showEmpty = data && !isLoading && data.messages_this_month === 0

  return (
    <AppShell>
      <PageWrapper className="h-full min-h-0 flex flex-col">
        <PageScrollLayout
          containerClassName="max-w-4xl mx-auto w-full"
          header={(
            <div className="text-center md:text-left mb-2">
              <motion.h1 variants={itemVariants} className="text-[22px] font-bold text-zinc-900 dark:text-zinc-100 tracking-tight mb-2">
                {t('myUsagePageTitle')}
              </motion.h1>
              <motion.p variants={itemVariants} className="text-[13px] text-zinc-400 dark:text-zinc-500 leading-relaxed">
                {t('myUsagePageSubtitle')}
              </motion.p>
            </div>
          )}
        >
          {!accessToken && (
            <p className="text-[13px] text-zinc-500 py-6">{t('myUsageError')}</p>
          )}

          {accessToken && isLoading && (
            <div className="flex flex-col items-center justify-center py-16 gap-4">
              <LumaSpin size="md" />
              <span className="text-[13px] text-zinc-400">{t('myUsageLoading')}</span>
            </div>
          )}

          {accessToken && isError && !isLoading && (
            <p className="text-[13px] text-zinc-500 py-4 rounded-lg bg-zinc-50 dark:bg-zinc-800/50 px-4 border border-zinc-200/60 dark:border-zinc-700/60">
              {t('myUsageError')}
            </p>
          )}

          {accessToken && data && !isLoading && !isError && (
            <div className="space-y-8">
              {showEmpty && (
                <p className="text-[13px] text-zinc-500 dark:text-zinc-400 py-2 px-1">
                  {t('myUsageEmpty')}
                </p>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <UsageCard
                  label={t('messagesThisMonthCard')}
                  value={formatInt(data.messages_this_month)}
                  icon={MessageSquare}
                />
                <UsageCard
                  label={t('budgetUsedCard')}
                  value={formatBudgetK(data.token_budget_used)}
                  icon={Gauge}
                />
                <UsageCard
                  label={t('budgetResetsCard')}
                  value={formatResetDate(data.budget_reset_date, locale)}
                  icon={CalendarDays}
                />
              </div>

              {data.token_budget_limit > 0 && (
                <motion.div
                  variants={itemVariants}
                  className="rounded-xl border border-zinc-200/80 dark:border-zinc-800/60 bg-white dark:bg-zinc-900/40 p-5 shadow-sm"
                >
                  <p className="text-[13px] font-medium text-zinc-500 dark:text-zinc-400 mb-3">
                    {t('monthlyTokenBudgetLabel')}
                  </p>
                  <div
                    className={`h-2.5 w-full rounded-full overflow-hidden ${
                      highUsage ? 'bg-red-100 dark:bg-red-950/40' : 'bg-zinc-100 dark:bg-zinc-800'
                    }`}
                  >
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        highUsage ? 'bg-red-500' : 'bg-orange-500'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <p className="text-[12px] text-zinc-500 dark:text-zinc-400 mt-2 tabular-nums">
                    {t('tokensUsedOfLabel', {
                      used: formatInt(data.token_budget_used),
                      limit: formatInt(data.token_budget_limit),
                    })}
                  </p>
                </motion.div>
              )}

              <motion.div
                variants={itemVariants}
                className="rounded-xl border border-zinc-200/80 dark:border-zinc-800/60 bg-white dark:bg-zinc-900/40 p-5 shadow-sm"
              >
                <h2 className="text-[14px] font-semibold text-zinc-900 dark:text-zinc-100 mb-4">
                  {t('chartActivityTitle')}
                </h2>
                <ActivityChart dailyMessages={data.daily_messages} t={t} />
              </motion.div>
            </div>
          )}
        </PageScrollLayout>
      </PageWrapper>
    </AppShell>
  )
}
