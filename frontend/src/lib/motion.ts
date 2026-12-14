import type { Variants, Transition } from 'framer-motion'

export const EASE = [0.22, 1, 0.36, 1] as const

export const transition = (duration = 0.32, delay = 0): Transition => ({
  duration,
  delay,
  ease: EASE,
})

export const pageVariants: Variants = {
  initial: { opacity: 0, y: 14, scale: 0.994, filter: 'blur(3px)' },
  animate: { opacity: 1, y: 0, scale: 1, filter: 'blur(0px)' },
  exit: { opacity: 0, y: -10, scale: 0.996, filter: 'blur(2px)' },
}

export const fadeUp: Variants = {
  initial: { opacity: 0, y: 18 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -8 },
}

export const fadeIn: Variants = {
  initial: { opacity: 0 },
  animate: { opacity: 1 },
  exit: { opacity: 0 },
}

export const stagger = (staggerChildren = 0.055, delayChildren = 0.04): Variants => ({
  initial: {},
  animate: { transition: { staggerChildren, delayChildren } },
  exit: { transition: { staggerChildren: 0.025, staggerDirection: -1 } },
})

export const letterVariants: Variants = {
  initial: { opacity: 0, y: '0.42em', filter: 'blur(6px)' },
  animate: { opacity: 1, y: 0, filter: 'blur(0px)' },
}

export const panelVariants: Variants = {
  initial: { opacity: 0, y: 14 },
  animate: { opacity: 1, y: 0 },
}

export const drawerVariants: Variants = {
  initial: { x: '100%', opacity: 0 },
  animate: { x: 0, opacity: 1 },
  exit: { x: '100%', opacity: 0 },
}

export const listItemVariants: Variants = {
  initial: { opacity: 0, x: 12 },
  animate: { opacity: 1, x: 0 },
  exit: { opacity: 0, x: -8 },
}

export function useMotionEnabled(reduced: boolean | null) {
  return !reduced
}
