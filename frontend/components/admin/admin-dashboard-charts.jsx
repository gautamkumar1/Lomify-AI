'use client'

import { useContext, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  ArcElement,
  Tooltip,
  Legend,
} from 'chart.js'
import { Bar, Pie } from 'react-chartjs-2'
import { ThemeContext } from '@/context/themeContext'

ChartJS.register(CategoryScale, LinearScale, BarElement, ArcElement, Tooltip, Legend)

const ORANGE = '#71717a'
const ORANGE_DIM = 'rgba(113, 113, 122, 0.15)'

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

export function UsersByMonthBar({ usersByMonth = [] }) {
  const { t } = useTranslation()
  const theme = useChartTheme()

  const data = useMemo(() => {
    const labels = usersByMonth.map((m) => m.month)
    const values = usersByMonth.map((m) => m.count)
    return {
      labels,
      datasets: [
        {
          label: t('chartDatasetNewUsers'),
          data: values,
          backgroundColor: ORANGE_DIM,
          borderColor: ORANGE,
          borderWidth: 1.5,
          borderRadius: 6,
          maxBarThickness: 48,
        },
      ],
    }
  }, [usersByMonth, t])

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
          grid: { color: theme.grid },
          ticks: { color: theme.text, precision: 0 },
        },
      },
    }),
    [theme]
  )

  if (!usersByMonth.length) {
    return (
      <div className="h-[220px] flex items-center justify-center rounded-xl border border-dashed border-zinc-200 dark:border-zinc-700 text-[13px] text-zinc-400">
        {t('emptyNoUserSignupData')}
      </div>
    )
  }

  return (
    <div className="h-[260px] w-full">
      <Bar data={data} options={options} />
    </div>
  )
}

export function BranchStatusPie({ active, inactive }) {
  const { t } = useTranslation()
  const theme = useChartTheme()

  const data = useMemo(
    () => ({
      labels: [t('chartLegendActiveBranches'), t('chartLegendInactiveBranches')],
      datasets: [
        {
          data: [active, inactive],
          backgroundColor: [
            'rgba(234, 88, 12, 0.85)',
            theme.dark ? 'rgba(113, 113, 122, 0.5)' : 'rgba(161, 161, 170, 0.45)',
          ],
          borderWidth: 0,
          hoverOffset: 6,
        },
      ],
    }),
    [active, inactive, theme.dark, t]
  )

  const options = useMemo(
    () => ({
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          display: true,
          position: 'bottom',
          labels: { color: theme.text, font: { size: 11 }, padding: 14, usePointStyle: true },
        },
        tooltip: {
          backgroundColor: theme.dark ? '#27272a' : '#ffffff',
          titleColor: theme.textStrong,
          bodyColor: theme.text,
          borderColor: theme.border,
          borderWidth: 1,
        },
      },
    }),
    [theme]
  )

  const total = active + inactive
  if (total === 0) {
    return (
      <div className="h-[220px] flex items-center justify-center rounded-xl border border-dashed border-zinc-200 dark:border-zinc-700 text-[13px] text-zinc-400">
        {t('emptyNoBranchesYet')}
      </div>
    )
  }

  return (
    <div className="h-[240px] w-full max-w-[280px] mx-auto">
      <Pie data={data} options={options} />
    </div>
  )
}

export function UsersPerBranchBar({ items = [] }) {
  const { t } = useTranslation()
  const theme = useChartTheme()

  const data = useMemo(() => {
    const labels = items.map((i) => (i.branch_name.length > 18 ? `${i.branch_name.slice(0, 16)}…` : i.branch_name))
    const values = items.map((i) => i.user_count)
    return {
      labels,
      datasets: [
        {
          label: t('chartDatasetUsers'),
          data: values,
          backgroundColor: ORANGE_DIM,
          borderColor: ORANGE,
          borderWidth: 1.5,
          borderRadius: 4,
          maxBarThickness: 36,
        },
      ],
    }
  }, [items, t])

  const options = useMemo(
    () => ({
      indexAxis: 'y',
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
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
          beginAtZero: true,
          grid: { color: theme.grid },
          ticks: { color: theme.text, precision: 0 },
        },
        y: {
          grid: { display: false },
          ticks: { color: theme.text, font: { size: 10 } },
        },
      },
    }),
    [theme]
  )

  if (!items.length) {
    return (
      <div className="h-[200px] flex items-center justify-center rounded-xl border border-dashed border-zinc-200 dark:border-zinc-700 text-[13px] text-zinc-400">
        {t('emptyNoBranchData')}
      </div>
    )
  }

  return (
    <div className="h-[min(320px,50vh)] w-full min-h-[180px]">
      <Bar data={data} options={options} />
    </div>
  )
}
