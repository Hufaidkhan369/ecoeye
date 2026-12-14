import { useEffect, useState, type ReactNode } from 'react'
import {
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  type HTMLMotionProps,
} from 'framer-motion'
import { EASE, transition } from '../lib/motion'

export function Panel({
  children,
  className = '',
  hover = false,
  ...props
}: HTMLMotionProps<'div'> & { children: ReactNode; className?: string; hover?: boolean }) {
  return (
    <motion.div
      className={`panel ${hover ? 'panel-hover' : ''} ${className}`}
      variants={{
        initial: { opacity: 0, y: 14 },
        animate: { opacity: 1, y: 0, transition: transition(0.34) },
      }}
      {...props}
    >
      {children}
    </motion.div>
  )
}

export function SectionHeader({
  kicker,
  title,
  description,
  action,
}: {
  kicker?: string
  title: string
  description?: string
  action?: ReactNode
}) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-4 mb-6">
      <div>
        {kicker && <div className="kicker mb-2">{kicker}</div>}
        <h1 className="text-[27px] md:text-[32px] leading-tight m-0">{title}</h1>
        {description && <p className="text-[13px] text-[var(--muted)] mt-2 mb-0 max-w-[780px] leading-relaxed">{description}</p>}
      </div>
      {action && <div className="flex items-center gap-2 flex-wrap">{action}</div>}
    </div>
  )
}

export function Badge({ level, children }: { level: string; children?: ReactNode }) {
  const l = (level || '').toLowerCase()
  const cls =
    l === 'critical'
      ? 'badge-critical'
      : l === 'high'
        ? 'badge-high'
        : l === 'medium'
          ? 'badge-medium'
          : l === 'low'
            ? 'badge-low'
            : 'badge-info'
  return <span className={`badge ${cls}`}>{children ?? level}</span>
}

export function Skeleton({ className = '' }: { className?: string }) {
  return <div className={`skeleton ${className}`} aria-hidden="true" />
}

export function AnimatedNumber({
  value,
  format,
  duration = 0.85,
}: {
  value: number
  format?: (n: number) => string
  duration?: number
}) {
  const mv = useMotionValue(0)
  const reduced = useReducedMotion()
  const fmt = format ?? ((n: number) => Math.round(n).toLocaleString())
  const [display, setDisplay] = useState(fmt(0))

  useEffect(() => {
    if (reduced) {
      mv.set(value)
      setDisplay(fmt(value))
      return
    }
    const controls = animate(mv, value, {
      duration,
      ease: EASE,
      onUpdate: (v) => setDisplay(fmt(v)),
    })
    return () => controls.stop()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, reduced, duration])

  return <>{display}</>
}

export function StatCard({
  label,
  value,
  suffix,
  icon,
  accent = 'var(--accent-2)',
  loading = false,
  index = 0,
}: {
  label: string
  value: number | string
  suffix?: string
  icon?: ReactNode
  accent?: string
  loading?: boolean
  index?: number
}) {
  return (
    <motion.div
      className="panel panel-hover p-4 md:p-5"
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={transition(0.36, index * 0.045)}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="text-[11.5px] text-[var(--muted)] leading-tight">{label}</div>
        {icon && <span style={{ color: accent }}>{icon}</span>}
      </div>
      <div className="stat-value mt-4" style={{ color: '#f1fbf7' }}>
        {loading ? (
          <Skeleton className="h-7 w-20" />
        ) : typeof value === 'number' ? (
          <AnimatedNumber value={value} />
        ) : (
          value
        )}
        {suffix && <span className="text-[13px] font-normal text-[var(--muted)] ml-1.5">{suffix}</span>}
      </div>
    </motion.div>
  )
}

export function EmptyState({
  icon,
  title,
  description,
}: {
  icon?: ReactNode
  title: string
  description?: string
}) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-14 px-5">
      {icon && (
        <motion.div
          className="mb-4 text-[var(--accent-2)]"
          initial={{ opacity: 0, scale: 0.8, rotate: -8 }}
          animate={{ opacity: 1, scale: 1, rotate: 0 }}
          transition={transition(0.4)}
        >
          {icon}
        </motion.div>
      )}
      <div className="font-semibold text-[15px]">{title}</div>
      {description && <div className="text-[12.5px] text-[var(--muted)] mt-1.5 max-w-[440px] leading-relaxed">{description}</div>}
    </div>
  )
}

export function Meter({ value, color = 'var(--accent)' }: { value: number; color?: string }) {
  const pct = Math.max(0, Math.min(100, value * 100))
  return (
    <div className="h-1.5 w-full rounded-full bg-[rgba(255,255,255,0.06)] overflow-hidden">
      <motion.div
        className="h-full rounded-full"
        style={{ background: color, boxShadow: `0 0 12px ${color}` }}
        initial={{ width: 0 }}
        animate={{ width: `${pct}%` }}
        transition={transition(0.7)}
      />
    </div>
  )
}
