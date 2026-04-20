'use client'

import { useContext, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts'
import { ThemeContext } from '@/context/themeContext'

/**
 * Recharts: interactive area trend (complements Chart.js bar on the dashboard).
 */
export function UsersTrendArea({ usersByMonth = [] }) {
  const { t } = useTranslation()
  const ctx = useContext(ThemeContext)
  const dark = ctx?.theme === 'dark'

  const data = useMemo(
    () => usersByMonth.map((m) => ({ name: m.month, users: m.count })),
    [usersByMonth]
  )

  const stroke = '#71717a'
  const fill = dark ? 'rgba(234, 88, 12, 0.25)' : 'rgba(234, 88, 12, 0.15)'

  if (!data.length) {
    return (
      <div className="h-[200px] flex items-center justify-center rounded-xl border border-dashed border-zinc-200 dark:border-zinc-700 text-[13px] text-zinc-400">
        {t('emptyNoTrendData')}
      </div>
    )
  }

  return (
    <div className="h-[240px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id="colorUsers" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor={stroke} stopOpacity={0.35} />
              <stop offset="95%" stopColor={stroke} stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke={dark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)'} vertical={false} />
          <XAxis dataKey="name" tick={{ fontSize: 10, fill: dark ? '#a1a1aa' : '#52525b' }} axisLine={false} tickLine={false} />
          <YAxis tick={{ fontSize: 10, fill: dark ? '#a1a1aa' : '#52525b' }} axisLine={false} tickLine={false} allowDecimals={false} />
          <Tooltip
            contentStyle={{
              backgroundColor: dark ? '#27272a' : '#fff',
              border: `1px solid ${dark ? '#3f3f46' : '#e4e4e7'}`,
              borderRadius: 8,
              fontSize: 12,
            }}
            labelStyle={{ color: dark ? '#f4f4f5' : '#18181b' }}
          />
          <Area type="monotone" dataKey="users" stroke={stroke} strokeWidth={2} fillOpacity={1} fill="url(#colorUsers)" />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  )
}
