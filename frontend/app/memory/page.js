'use client'

import AppShell from '@/components/layout/AppShell'
import { motion } from 'framer-motion'
import { Brain, Sparkles, Bell } from 'lucide-react'
import { PageWrapper, itemVariants } from '@/components/ui/page-wrapper'
import { PageScrollLayout } from '@/components/ui/page-scroll-layout'

export default function MemoryPage() {
  return (
    <AppShell>
      <PageWrapper className="h-full min-h-0 flex flex-col">
        <PageScrollLayout
          containerClassName="max-w-2xl mx-auto w-full"
          header={(
            <div className="text-center md:text-left mb-2">
              <motion.h1 variants={itemVariants} className="text-[22px] font-bold text-zinc-900 dark:text-zinc-100 tracking-tight mb-2">
                Memory
              </motion.h1>
              <motion.p variants={itemVariants} className="text-[13px] text-zinc-400 dark:text-zinc-500 leading-relaxed">
                LomexAI will remember context across conversations — preferences, decisions, and key facts — so every session feels like a continuation, not a fresh start.
              </motion.p>
            </div>
          )}
        >
        <div className="flex flex-col items-center text-center max-w-sm w-full mx-auto pt-2">

            {/* Icon */}
            <motion.div variants={itemVariants} className="relative mb-6">
              <div className="w-16 h-16 rounded-2xl bg-violet-50 dark:bg-violet-950/30 flex items-center justify-center shadow-sm">
                <Brain className="w-7 h-7 text-violet-400 dark:text-violet-500" strokeWidth={1.5} />
              </div>
              <div className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-violet-600 dark:bg-violet-500 flex items-center justify-center shadow-sm">
                <Sparkles className="w-2.5 h-2.5 text-white" strokeWidth={2} />
              </div>
            </motion.div>

            {/* Badge */}
            <motion.span
              variants={itemVariants}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-violet-50 dark:bg-violet-950/30 text-violet-500 dark:text-violet-400 text-[11px] font-semibold uppercase tracking-wider mb-4 border border-violet-100 dark:border-violet-900/50"
            >
              <motion.span
                animate={{ opacity: [1, 0.3, 1] }}
                transition={{ duration: 2, repeat: Infinity }}
                className="w-1.5 h-1.5 rounded-full bg-violet-400"
              />
              Coming soon
            </motion.span>

            {/* Skeleton preview */}
            <motion.div variants={itemVariants} className="w-full space-y-2.5 mb-8 opacity-40 pointer-events-none select-none">
              {[80, 60, 92, 50, 72].map((w, i) => (
                <div key={i} className="bg-zinc-100 dark:bg-zinc-800 rounded-xl px-4 py-3.5 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3 flex-1">
                    <div className="w-1.5 h-1.5 rounded-full bg-violet-300 shrink-0" />
                    <div className="h-2 skeleton rounded-full" style={{ width: `${w}%` }} />
                  </div>
                  <div className="h-2 w-10 skeleton rounded-full shrink-0" />
                </div>
              ))}
            </motion.div>

            <motion.button
              variants={itemVariants}
              type="button"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.97 }}
              className="
                inline-flex items-center gap-2
                bg-violet-600 dark:bg-violet-500 text-white
                text-[13px] font-medium
                px-4 py-2.5 rounded-lg
                hover:bg-violet-700 dark:hover:bg-violet-400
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
