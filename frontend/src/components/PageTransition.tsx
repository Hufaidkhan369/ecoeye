import { motion, useReducedMotion } from 'framer-motion'
import type { ReactNode } from 'react'
import { EASE } from '../lib/motion'

export default function PageTransition({ children }: { children: ReactNode }) {
  const reduced = useReducedMotion()
  return (
    <motion.main
      className="px-4 sm:px-6 lg:px-8 py-6 lg:py-7 max-w-[1600px] mx-auto w-full"
      initial={reduced ? false : { opacity: 0, y: 16, scale: 0.995, filter: 'blur(4px)' }}
      animate={{ opacity: 1, y: 0, scale: 1, filter: 'blur(0px)' }}
      exit={reduced ? { opacity: 0 } : { opacity: 0, y: -12, scale: 0.997, filter: 'blur(3px)' }}
      transition={{ duration: reduced ? 0.12 : 0.32, ease: EASE }}
    >
      {children}
    </motion.main>
  )
}
