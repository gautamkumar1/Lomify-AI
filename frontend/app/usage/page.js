'use client'

import AppShell from '@/components/layout/AppShell'
import { motion } from 'framer-motion'
import { BarChart3, Sparkles, Bell } from 'lucide-react'
import { PageWrapper, itemVariants } from '@/components/ui/page-wrapper'
import { PageScrollLayout } from '@/components/ui/page-scroll-layout'

export default function UsagePage() {
  return (
    <AppShell>
      <PageWrapper className="h-full min-h-0 flex flex-col">
        <PageScrollLayout
          containerClassName="max-w-4xl mx-auto w-full"
          header={(
            <div className="text-center md:text-left mb-2">
              <motion.h1 variants={itemVariants} className="text-[22px] font-bold text-zinc-900 dark:text-zinc-100 tracking-tight mb-2">
                Usage &amp; Analytics
              </motion.h1>
              <motion.p variants={itemVariants} className="text-[13px] text-zinc-400 dark:text-zinc-500 leading-relaxed">
                Token consumption, document embeddings, active sessions, and cost breakdowns — all in one place. We&apos;re putting the finishing touches on it.
              </motion.p>
            </div>
          )}
        >
        <div className="flex flex-col items-center text-center max-w-sm w-full mx-auto pt-2">

            <motion.div variants={itemVariants} className="relative mb-6">
              <div className="w-16 h-16 rounded-2xl bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center shadow-sm">
                <BarChart3 className="w-7 h-7 text-zinc-400 dark:text-zinc-500" strokeWidth={1.5} />
              </div>
              <div className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-zinc-900 dark:bg-zinc-100 flex items-center justify-center shadow-sm">
                <Sparkles className="w-2.5 h-2.5 text-white dark:text-zinc-900" strokeWidth={2} />
              </div>
            </motion.div>

            <motion.span
              variants={itemVariants}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-zinc-100 dark:bg-zinc-800 text-zinc-500 dark:text-zinc-400 text-[11px] font-semibold uppercase tracking-wider mb-4"
            >
              <motion.span
                animate={{ opacity: [1, 0.3, 1] }}
                transition={{ duration: 2, repeat: Infinity }}
                className="w-1.5 h-1.5 rounded-full bg-zinc-400 dark:bg-zinc-500"
              />
              Coming soon
            </motion.span>

            <motion.div variants={itemVariants} className="w-full space-y-3 mb-8 opacity-40 pointer-events-none select-none">
              <div className="grid grid-cols-3 gap-2">
                {[...Array(3)].map((_, i) => (
                  <div key={i} className="bg-zinc-100 dark:bg-zinc-800 rounded-xl p-3 space-y-2">
                    <div className="h-2 w-12 skeleton rounded-full" />
                    <div className="h-5 w-8 skeleton rounded-full" />
                    <div className="h-1.5 w-14 skeleton rounded-full" />
                  </div>
                ))}
              </div>
              <div className="bg-zinc-100 dark:bg-zinc-800 rounded-xl p-3">
                <div className="h-2 w-20 skeleton rounded-full mb-3" />
                <div className="flex items-end gap-1.5 h-12">
                  {[40, 65, 30, 80, 55, 70, 45].map((h, i) => (
                    <div
                      key={i}
                      className="flex-1 bg-zinc-300 dark:bg-zinc-700 rounded-t-sm"
                      style={{ height: `${h}%` }}
                    />
                  ))}
                </div>
              </div>
              <div className="bg-zinc-100 dark:bg-zinc-800 rounded-xl p-3 space-y-2">
                <div className="flex justify-between">
                  <div className="h-2 w-16 skeleton rounded-full" />
                  <div className="h-2 w-8 skeleton rounded-full" />
                </div>
                <div className="h-2 bg-zinc-200 dark:bg-zinc-700 rounded-full overflow-hidden">
                  <div className="h-full w-3/5 bg-zinc-300 dark:bg-zinc-600 rounded-full" />
                </div>
              </div>
            </motion.div>

            <motion.button
              variants={itemVariants}
              type="button"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.97 }}
              className="
                inline-flex items-center gap-2
                bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900
                text-[13px] font-medium
                px-4 py-2.5 rounded-lg
                hover:bg-zinc-700 dark:hover:bg-zinc-200
                transition-all duration-150 shadow-sm
              "
            >
              <Bell className="w-3.5 h-3.5" strokeWidth={2} />
              Notify me when it&apos;s ready
            </motion.button>

        </div>
        </PageScrollLayout>
      </PageWrapper>
    </AppShell>
  )
}
