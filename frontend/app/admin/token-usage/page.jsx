'use client'

import { useContext, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Tooltip,
  Legend,
} from 'chart.js'
import { Bar } from 'react-chartjs-2'
import { motion } from 'framer-motion'
import { BarChart3, Hash, Coins, Layers, MessageSquare } from 'lucide-react'
import { useGetUsageStatsQuery } from '@/lib/ApiSlice'
import { PageWrapper, itemVariants } from '@/components/ui/page-wrapper'
import { PageScrollLayout } from '@/components/ui/page-scroll-layout'
import { LumaSpin } from '@/components/ui/luma-spin'
import { ThemeContext } from '@/context/themeContext'

ChartJS.register(CategoryScale, LinearScale, BarElement, Tooltip, Legend)

const ORANGE = '#ea580c'
const ORANGE_DIM = 'rgba(234, 88, 12, 0.35)'
const TEAL = '#0d9488'
const TEAL_DIM = 'rgba(13, 148, 136, 0.35)'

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

function formatUsd(n) {
  const v = Number(n) || 0
  return `$${v.toFixed(4)} USD`
}

function formatInt(n) {
  return Number(n || 0).toLocaleString()
}

function StatCard({ label, value, icon: Icon }) {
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
      <p className="text-2xl font-bold text-zinc-900 dark:text-zinc-100 tracking-tight tabular-nums break-all">
        {value}
      </p>
    </motion.div>
  )
}

function DailyUsageChart({ daily, t }) {
  const theme = useChartTheme()

  const data = useMemo(() => {
    const labels = daily.map((d) => d.date)
    return {
      labels,
      datasets: [
        {
          label: t('chartDatasetPromptTokens'),
          data: daily.map((d) => d.prompt_tokens),
          backgroundColor: ORANGE_DIM,
          borderColor: ORANGE,
          borderWidth: 1.5,
          borderRadius: 6,
          maxBarThickness: 28,
        },
        {
          label: t('chartDatasetCompletionTokens'),
          data: daily.map((d) => d.completion_tokens),
          backgroundColor: TEAL_DIM,
          borderColor: TEAL,
          borderWidth: 1.5,
          borderRadius: 6,
          maxBarThickness: 28,
        },
      ],
    }
  }, [daily, t])

  const options = useMemo(
    () => ({
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          display: true,
          position: 'bottom',
          labels: { color: theme.text, font: { size: 11 }, padding: 16 },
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
          ticks: { color: theme.text, maxRotation: 45, minRotation: 0 },
        },
        y: {
          beginAtZero: true,
          stacked: false,
          grid: { color: theme.grid },
          ticks: { color: theme.text, precision: 0 },
        },
      },
    }),
    [theme]
  )

  if (!daily.length) {
    return (
      <div className="h-[240px] flex items-center justify-center rounded-xl border border-dashed border-zinc-200 dark:border-zinc-700 text-[13px] text-zinc-400">
        {t('emptyTokenUsage')}
      </div>
    )
  }

  return (
    <div className="h-[280px] w-full">
      <Bar data={data} options={options} />
    </div>
  )
}

const PERIOD_OPTIONS = [
  { days: 7, labelKey: 'periodLast7Days' },
  { days: 30, labelKey: 'periodLast30Days' },
  { days: 90, labelKey: 'periodLast90Days' },
]

export default function TokenUsagePage() {
  const { t } = useTranslation()
  const [days, setDays] = useState(30)
  const { data, isLoading, isError } = useGetUsageStatsQuery(days)

  const header = (
    <motion.div variants={itemVariants} className="mb-2 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="text-[22px] font-bold text-zinc-900 dark:text-zinc-100 tracking-tight">
          {t('tokenUsage')}
        </h1>
        <p className="text-[13px] text-zinc-400 dark:text-zinc-500 mt-0.5">
          {t('tokenUsageSubtitle')}
        </p>
      </div>
      <div className="shrink-0">
        <label className="sr-only" htmlFor="token-usage-period">
          Period
        </label>
        <select
          id="token-usage-period"
          value={days}
          onChange={(e) => setDays(Number(e.target.value))}
          className="w-full sm:w-auto min-w-[180px] px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100 text-sm"
        >
          {PERIOD_OPTIONS.map((opt) => (
            <option key={opt.days} value={opt.days}>
              {t(opt.labelKey)}
            </option>
          ))}
        </select>
      </div>
    </motion.div>
  )

  return (
    <PageWrapper className="h-full min-h-0 flex flex-col">
      <PageScrollLayout header={header}>
        {isLoading && (
          <div className="flex flex-col items-center justify-center py-20 gap-4">
            <LumaSpin size="md" />
            <span className="text-[13px] text-zinc-400">{t('loadingTokenUsage')}</span>
          </div>
        )}

        {isError && !isLoading && (
          <p className="text-[13px] text-red-500 py-8">{t('failedTokenUsage')}</p>
        )}

        {data && !isLoading && !isError && (
          <div className="space-y-8">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
              <StatCard
                label={t('tokenUsageTotalMessages')}
                value={formatInt(data.total_messages)}
                icon={MessageSquare}
              />
              <StatCard
                label={t('tokenUsageTotalTokens')}
                value={formatInt(data.total_tokens)}
                icon={Hash}
              />
              <StatCard
                label={t('tokenUsagePromptTokens')}
                value={formatInt(data.total_prompt_tokens)}
                icon={Layers}
              />
              <StatCard
                label={t('tokenUsageCompletionTokens')}
                value={formatInt(data.total_completion_tokens)}
                icon={Layers}
              />
              <StatCard
                label={t('tokenUsageEstimatedCost')}
                value={formatUsd(data.estimated_cost_usd)}
                icon={Coins}
              />
            </div>

            <motion.div
              variants={itemVariants}
              className="rounded-xl border border-zinc-200/80 dark:border-zinc-800/60 bg-white dark:bg-zinc-900/40 p-5 shadow-sm"
            >
              <div className="flex items-center gap-2 mb-4">
                <BarChart3 className="w-4 h-4 text-orange-500" strokeWidth={1.8} />
                <h2 className="text-[14px] font-semibold text-zinc-900 dark:text-zinc-100">
                  {t('tokenUsageDailyChartTitle')}
                </h2>
              </div>
              <DailyUsageChart daily={data.daily ?? []} t={t} />
            </motion.div>

            <motion.div
              variants={itemVariants}
              className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl overflow-hidden min-h-0 flex flex-col"
            >
              <div className="px-5 py-4 border-b border-zinc-200 dark:border-zinc-800">
                <h2 className="text-[14px] font-semibold text-zinc-900 dark:text-zinc-100">
                  {t('tokenUsageTenantTableTitle')}
                </h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm min-w-[900px]">
                  <thead className="bg-zinc-50 dark:bg-zinc-800/95 border-b border-zinc-200 dark:border-zinc-700">
                    <tr>
                      {[
                        'tenantNameCol',
                        'messagesCol',
                        'tokenUsagePromptTokens',
                        'tokenUsageCompletionTokens',
                        'tokenUsageTotalTokens',
                        'tokenUsageEstimatedCost',
                      ].map((key) => (
                        <th
                          key={key}
                          className="text-left text-[11px] font-semibold text-zinc-400 dark:text-zinc-500 uppercase tracking-wide px-5 py-3"
                        >
                          {t(key)}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
                    {(data.by_tenant ?? []).length === 0 ? (
                      <tr>
                        <td colSpan={6} className="px-5 py-8 text-center text-zinc-500">
                          {t('emptyTokenUsage')}
                        </td>
                      </tr>
                    ) : (
                      (data.by_tenant ?? []).map((row) => (
                        <tr key={row.tenant_id} className="hover:bg-zinc-50 dark:hover:bg-zinc-800/40">
                          <td className="px-5 py-3.5 text-zinc-900 dark:text-zinc-100 font-medium">
                            {row.tenant_name || '—'}
                          </td>
                          <td className="px-5 py-3.5 text-zinc-700 dark:text-zinc-300 tabular-nums">
                            {formatInt(row.message_count)}
                          </td>
                          <td className="px-5 py-3.5 text-zinc-700 dark:text-zinc-300 tabular-nums">
                            {formatInt(row.prompt_tokens)}
                          </td>
                          <td className="px-5 py-3.5 text-zinc-700 dark:text-zinc-300 tabular-nums">
                            {formatInt(row.completion_tokens)}
                          </td>
                          <td className="px-5 py-3.5 text-zinc-700 dark:text-zinc-300 tabular-nums">
                            {formatInt(row.total_tokens)}
                          </td>
                          <td className="px-5 py-3.5 text-zinc-600 dark:text-zinc-400 tabular-nums">
                            {formatUsd(row.estimated_cost_usd)}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </motion.div>
          </div>
        )}
      </PageScrollLayout>
    </PageWrapper>
  )
}
