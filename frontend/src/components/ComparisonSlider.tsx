import { useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { GitCompareArrows, Minus, Plus, RotateCcw } from 'lucide-react'
import { EASE } from '../lib/motion'

export default function ComparisonSlider({
  before,
  after,
  beforeLabel,
  afterLabel,
}: {
  before: string
  after: string
  beforeLabel: string
  afterLabel: string
}) {
  const [pos, setPos] = useState(50)
  const [zoom, setZoom] = useState(1)
  const dragging = useRef(false)
  const ref = useRef<HTMLDivElement>(null)
  const reduced = useReducedMotion()

  const update = (clientX: number) => {
    const el = ref.current
    if (!el) return
    const r = el.getBoundingClientRect()
    setPos(Math.min(100, Math.max(0, ((clientX - r.left) / r.width) * 100)))
  }

  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('[data-ui]')) return
    dragging.current = true
    e.currentTarget.setPointerCapture(e.pointerId)
    update(e.clientX)
  }
  const onPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (dragging.current) update(e.clientX)
  }
  const end = () => {
    dragging.current = false
  }

  return (
    <div
      ref={ref}
      className="relative select-none rounded-2xl overflow-hidden border border-[var(--line-strong)] bg-[#060b0f]"
      style={{ height: 420, touchAction: 'none', cursor: 'ew-resize' }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={end}
      onPointerCancel={end}
      onKeyDown={(e) => {
        if (e.key === 'ArrowLeft') setPos((p) => Math.max(0, p - 2))
        if (e.key === 'ArrowRight') setPos((p) => Math.min(100, p + 2))
      }}
      tabIndex={0}
      role="slider"
      aria-label="Satellite before and after comparison"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(pos)}
    >
      <motion.img
        src={after}
        alt="Later satellite observation"
        draggable={false}
        className="absolute inset-0 w-full h-full object-cover pointer-events-none"
        animate={{ scale: zoom }}
        transition={{ duration: reduced ? 0 : 0.28, ease: EASE }}
      />
      <motion.img
        src={before}
        alt="Earlier satellite observation"
        draggable={false}
        className="absolute inset-0 w-full h-full object-cover pointer-events-none"
        initial={false}
        animate={{ clipPath: `inset(0 ${100 - pos}% 0 0)`, scale: zoom }}
        transition={{ duration: reduced ? 0 : 0.08, ease: 'linear' }}
      />

      <motion.div
        className="absolute top-0 bottom-0 w-[2px] bg-[var(--accent-2)] z-[3]"
        style={{ left: `${pos}%`, boxShadow: '0 0 22px 3px rgba(94,234,212,.35)' }}
        animate={{ left: `${pos}%` }}
        transition={{ duration: reduced ? 0 : 0.06, ease: 'linear' }}
      />
      <motion.div
        className="absolute top-1/2 z-[4] compare-handle"
        style={{ left: `${pos}%` }}
        animate={{ left: `${pos}%` }}
        transition={{ duration: reduced ? 0 : 0.06, ease: 'linear' }}
      >
        <GitCompareArrows size={16} />
      </motion.div>

      <motion.div
        className="compare-label z-[5]"
        style={{ left: 14 }}
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
      >
        BEFORE · {beforeLabel}
      </motion.div>
      <motion.div
        className="compare-label z-[5]"
        style={{ right: 14 }}
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, delay: 0.06 }}
      >
        AFTER · {afterLabel}
      </motion.div>

      <div data-ui className="absolute bottom-3 right-3 z-[6] flex items-center gap-1.5">
        <button className="icon-btn !w-8 !h-8" onClick={() => setZoom((z) => Math.max(1, +(z - 0.25).toFixed(2)))} aria-label="Zoom out">
          <Minus size={13} />
        </button>
        <span className="mono text-[10px] text-[var(--muted)] w-9 text-center">{zoom.toFixed(2)}x</span>
        <button className="icon-btn !w-8 !h-8" onClick={() => setZoom((z) => Math.min(2.5, +(z + 0.25).toFixed(2)))} aria-label="Zoom in">
          <Plus size={13} />
        </button>
        <button
          className="icon-btn !w-8 !h-8"
          onClick={() => {
            setZoom(1)
            setPos(50)
          }}
          aria-label="Reset comparison"
        >
          <RotateCcw size={13} />
        </button>
      </div>
    </div>
  )
}
