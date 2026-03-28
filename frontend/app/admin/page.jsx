'use client'

import Link from 'next/link'
import { useTranslation } from 'react-i18next'
import { motion } from 'framer-motion'
import { useGetDashboardStatsQuery } from '@/lib/ApiSlice'
import {
  Users, GitBranch, Building2, UserCheck, ArrowRight, BarChart3,
} from 'lucide-react'
import { PageWrapper, itemVariants } from '@/components/ui/page-wrapper'
import { PageScrollLayout } from '@/components/ui/page-scroll-layout'
import { LumaSpin } from '@/components/ui/luma-spin'
import {
  UsersByMonthBar,
  BranchStatusPie,
  UsersPerBranchBar,
} from '@/components/admin/admin-dashboard-charts'
import { UsersTrendArea } from '@/components/admin/admin-recharts-trend'

function StatCard({ label, value, icon: Icon, sub }) {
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
      <p className="text-3xl font-bold text-zinc-900 dark:text-zinc-100 tracking-tight tabular-nums">{value}</p>
      {sub != null && (
        <p className="text-[11px] text-zinc-400 dark:text-zinc-500 mt-1">{sub}</p>
      )}
    </motion.div>
  )
}

export default function AdminDashboardPage() {
  const { t } = useTranslation()
  const { data, isLoading, isError } = useGetDashboardStatsQuery()

  const stats = data

  return (
    <PageWrapper className="h-full min-h-0 flex flex-col">
      <PageScrollLayout
        header={(
        <motion.div variants={itemVariants} className="mb-2">
          <h1 className="text-[22px] font-bold text-zinc-900 dark:text-zinc-100 tracking-tight">
            {t('dashboard') || 'Dashboard'}
          </h1>
          <p className="text-[13px] text-zinc-400 dark:text-zinc-500 mt-0.5">
            {t('adminDashboardSubtitle')}
          </p>
        </motion.div>
        )}
      >
        {isLoading && (
          <div className="flex flex-col items-center justify-center py-20 gap-4">
            <LumaSpin size="md" />
            <span className="text-[13px] text-zinc-400">{t('loadingDashboard')}</span>
          </div>
        )}

        {isError && !isLoading && (
          <p className="text-[13px] text-red-500 py-8">{t('failedDashboardStats')}</p>
        )}

        {stats && !isLoading && (
          <div className="space-y-8">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <StatCard
                label={t('totalUsers')}
                value={stats.total_users}
                icon={Users}
              />
              <StatCard
                label={t('totalTenants')}
                value={stats.total_tenants}
                icon={Building2}
                sub={t('tenantStatsSub', { active: stats.tenants_active, inactive: stats.tenants_inactive })}
              />
              <StatCard
                label={t('branches')}
                value={stats.branches_active + stats.branches_inactive}
                icon={GitBranch}
                sub={t('branchStatsSub', { active: stats.branches_active, inactive: stats.branches_inactive })}
              />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <motion.div
                variants={itemVariants}
                className="rounded-xl border border-zinc-200/80 dark:border-zinc-800/60 bg-white dark:bg-zinc-900/40 p-5 shadow-sm"
              >
                <div className="flex items-center gap-2 mb-4">
                  <BarChart3 className="w-4 h-4 text-orange-500" strokeWidth={1.8} />
                  <h2 className="text-[14px] font-semibold text-zinc-900 dark:text-zinc-100">
                    {t('newUsersByMonth')}
                  </h2>
                </div>
                <UsersByMonthBar usersByMonth={stats.users_by_month} />
              </motion.div>

              <motion.div
                variants={itemVariants}
                className="rounded-xl border border-zinc-200/80 dark:border-zinc-800/60 bg-white dark:bg-zinc-900/40 p-5 shadow-sm flex flex-col"
              >
                <div className="flex items-center gap-2 mb-4">
                  <UserCheck className="w-4 h-4 text-orange-500" strokeWidth={1.8} />
                  <h2 className="text-[14px] font-semibold text-zinc-900 dark:text-zinc-100">
                    {t('branchStatusChart')}
                  </h2>
                </div>
                <div className="flex-1 flex items-center justify-center">
                  <BranchStatusPie active={stats.branches_active} inactive={stats.branches_inactive} />
                </div>
              </motion.div>
            </div>

            <motion.div
              variants={itemVariants}
              className="rounded-xl border border-zinc-200/80 dark:border-zinc-800/60 bg-white dark:bg-zinc-900/40 p-5 shadow-sm"
            >
              <div className="flex items-center gap-2 mb-4">
                <BarChart3 className="w-4 h-4 text-orange-500" strokeWidth={1.8} />
                <h2 className="text-[14px] font-semibold text-zinc-900 dark:text-zinc-100">
                  {t('userSignupsTrend')}
                </h2>
              </div>
              <UsersTrendArea usersByMonth={stats.users_by_month} />
            </motion.div>

            <motion.div
              variants={itemVariants}
              className="rounded-xl border border-zinc-200/80 dark:border-zinc-800/60 bg-white dark:bg-zinc-900/40 p-5 shadow-sm"
            >
              <div className="flex items-center gap-2 mb-4">
                <Users className="w-4 h-4 text-orange-500" strokeWidth={1.8} />
                <h2 className="text-[14px] font-semibold text-zinc-900 dark:text-zinc-100">
                  {t('usersPerBranchChart')}
                </h2>
              </div>
              <UsersPerBranchBar items={stats.users_per_branch} />
            </motion.div>

            <motion.div
              variants={itemVariants}
              className="bg-white dark:bg-zinc-900/50 border border-zinc-200/80 dark:border-zinc-800/60 rounded-xl p-5 shadow-sm"
            >
              <h2 className="text-[13px] font-semibold text-zinc-900 dark:text-zinc-100 mb-3">
                {t('quickActions') || 'Quick actions'}
              </h2>
              <div className="flex flex-wrap gap-2">
                <Link
                  href="/admin/tenants"
                  className="
                    inline-flex items-center gap-1.5
                    px-3.5 py-2 rounded-lg text-[13px] font-medium
                    bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900
                    hover:bg-zinc-700 dark:hover:bg-zinc-200
                    transition-all duration-150 shadow-sm
                  "
                >
                  {t('manageTenants') || 'Manage tenants'}
                  <ArrowRight className="w-3.5 h-3.5" strokeWidth={2} />
                </Link>
                <Link
                  href="/admin/branches"
                  className="
                    inline-flex items-center gap-1.5
                    px-3.5 py-2 rounded-lg text-[13px] font-medium
                    border border-zinc-200 dark:border-zinc-700
                    text-zinc-700 dark:text-zinc-200
                    hover:bg-zinc-50 dark:hover:bg-zinc-800
                    transition-all duration-150
                  "
                >
                  {t('manageBranches') || 'Manage branches'}
                  <ArrowRight className="w-3.5 h-3.5" strokeWidth={2} />
                </Link>
              </div>
            </motion.div>
          </div>
        )}
      </PageScrollLayout>
    </PageWrapper>
  )
}
