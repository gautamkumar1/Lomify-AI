'use client'

import { motion } from 'framer-motion'

const variants = {
  hidden:  { opacity: 0, y: 14 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.42, ease: [0.22, 1, 0.36, 1] },
  },
}

const staggerVariants = {
  hidden: {},
  visible: {
    transition: { staggerChildren: 0.07, delayChildren: 0.06 },
  },
}

export const itemVariants = {
  hidden:  { opacity: 0, y: 12 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.38, ease: [0.22, 1, 0.36, 1] } },
}

/**
 * PageWrapper — wraps a page's content with fade+slide entrance.
 * Use `stagger` prop to also stagger direct children.
 */
export function PageWrapper({ children, className = '', stagger = false }) {
  return (
    <motion.div
      variants={stagger ? staggerVariants : variants}
      initial="hidden"
      animate="visible"
      exit="exit"
      className={className}
    >
      {children}
    </motion.div>
  )
}

export default PageWrapper
