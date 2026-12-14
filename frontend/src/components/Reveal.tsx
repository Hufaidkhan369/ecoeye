import type { ReactNode } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { EASE } from '../lib/motion'

export function Reveal({
  children,
  delay = 0,
  y = 22,
  className = '',
}: {
  children: ReactNode
  delay?: number
  y?: number
  className?: string
}) {
  const reduced = useReducedMotion()
  return (
    <motion.div
      className={className}
      initial={reduced ? false : { opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.18 }}
      transition={{ duration: reduced ? 0 : 0.55, delay, ease: EASE }}
    >
      {children}
    </motion.div>
  )
}

export function StaggerGroup({
  children,
  className = '',
  delay = 0,
  gap = 0.07,
}: {
  children: ReactNode
  className?: string
  delay?: number
  gap?: number
}) {
  const reduced = useReducedMotion()
  return (
    <motion.div
      className={className}
      initial="initial"
      whileInView="animate"
      viewport={{ once: true, amount: 0.15 }}
      variants={{
        initial: {},
        animate: { transition: { staggerChildren: reduced ? 0 : gap, delayChildren: delay } },
      }}
    >
      {children}
    </motion.div>
  )
}

export function StaggerItem({
  children,
  className = '',
}: {
  children: ReactNode
  className?: string
}) {
  const reduced = useReducedMotion()
  return (
    <motion.div
      className={className}
      variants={{
        initial: { opacity: 0, y: reduced ? 0 : 18 },
        animate: { opacity: 1, y: 0, transition: { duration: reduced ? 0 : 0.45, ease: EASE } },
      }}
    >
      {children}
    </motion.div>
  )
}

export function StaggerText({
  text,
  className = '',
  delay = 0,
}: {
  text: string
  className?: string
  delay?: number
}) {
  const reduced = useReducedMotion()
  return (
    <span className={className} aria-label={text}>
      {text.split('').map((ch, i) => (
        <motion.span
          key={`${ch}-${i}`}
          aria-hidden="true"
          className="inline-block"
          initial={reduced ? false : { opacity: 0, y: '0.45em', filter: 'blur(5px)' }}
          animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
          transition={{ duration: reduced ? 0 : 0.42, delay: delay + i * 0.018, ease: EASE }}
        >
          {ch === ' ' ? '\u00a0' : ch}
        </motion.span>
      ))}
    </span>
  )
}
