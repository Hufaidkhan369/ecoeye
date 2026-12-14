import { useEffect, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { Check, X, Radar, Satellite, Activity, ScanLine, Cpu, MapPinned, FileCheck2 } from 'lucide-react'
import { EASE, transition } from '../lib/motion'

const STAGES = [
  { label: 'Acquiring satellite imagery', detail: 'Searching Earth Search STAC for the nearest Sentinel-2 L2A scene', icon: Satellite },
  { label: 'Processing multispectral bands', detail: 'Decoding the visual asset and reading real pixel values', icon: ScanLine },
  { label: 'Analysing geographical changes', detail: 'Comparing spectral context and scene metadata', icon: Activity },
  { label: 'Running AI detection', detail: 'Scoring waste-like surface signals with the transparent baseline model', icon: Cpu },
  { label: 'Evaluating potential boundaries', detail: 'Estimating affected area and risk level', icon: MapPinned },
  { label: 'Preparing investigation results', detail: 'Persisting observation evidence and building the report', icon: FileCheck2 },
]

function elapsedLabel(seconds: number) {
  const s = Math.floor(seconds)
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`
}

export default function ScanOverlay({
  open,
  running,
  error,
  onClose,
  context = 'Real Sentinel-2 analysis',
}: {
  open: boolean
  running: boolean
  error?: string
  onClose?: () => void
  context?: string
}) {
  const reduced = useReducedMotion()
  const [elapsed, setElapsed] = useState(0)

  useEffect(() => {
    if (!open) {
      setElapsed(0)
      return
    }
    if (!running || error) return
    const id = window.setInterval(() => setElapsed((s) => s + 1), 1000)
    return () => window.clearInterval(id)
  }, [open, running, error])

  // No estimated percentage: the backend does not expose granular progress.
  // Stage completion is only asserted after the API resolves successfully.
  const done = !running && !error

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[999] flex items-center justify-center p-4 sm:p-6"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: reduced ? 0.1 : 0.25 }}
        >
          <motion.div
            className="absolute inset-0 bg-[#03070a]/86 backdrop-blur-xl"
            onClick={running ? undefined : onClose}
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={running ? 'Analysis in progress' : 'Analysis status'}
            className="relative w-full max-w-[620px] panel !bg-[rgba(10,18,25,.97)] !border-[rgba(94,234,212,.24)] shadow-[0_40px_100px_-30px_rgba(0,0,0,.95)]"
            initial={reduced ? false : { opacity: 0, y: 26, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduced ? { opacity: 0 } : { opacity: 0, y: 14, scale: 0.97 }}
            transition={{ duration: reduced ? 0.1 : 0.38, ease: EASE }}
          >
            <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-[var(--accent-2)] to-transparent opacity-70" />
            {running && <div className="scan-line" />}

            <div className="p-6 sm:p-8">
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-center gap-3">
                  <motion.div
                    className="w-11 h-11 rounded-xl flex items-center justify-center bg-[rgba(52,211,153,.12)] border border-[rgba(94,234,212,.3)] text-[var(--accent-2)]"
                    animate={running && !reduced ? { rotate: 360 } : { rotate: 0 }}
                    transition={{ duration: 9, repeat: running ? Infinity : 0, ease: 'linear' }}
                  >
                    <Radar size={21} />
                  </motion.div>
                  <div>
                    <div className="mono text-[10px] tracking-[0.2em] text-[var(--accent-2)]">
                      {error ? 'ANALYSIS INTERRUPTED' : running ? 'AWAITING BACKEND RESPONSE' : 'INTELLIGENCE READY'}
                    </div>
                    <h2 className="text-[20px] font-semibold mt-1 m-0">
                      {error ? 'Analysis could not complete' : running ? 'Scanning real satellite data' : 'Analysis complete'}
                    </h2>
                  </div>
                </div>
                {!running && onClose && (
                  <button className="icon-btn" onClick={onClose} aria-label="Close">
                    <X size={16} />
                  </button>
                )}
              </div>

              <p className="text-[12px] text-[var(--muted)] mt-4 mb-4">{context}</p>

              {error ? (
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="rounded-xl border border-[rgba(244,63,94,.3)] bg-[rgba(244,63,94,.08)] p-4 text-[12.5px] text-[#fecdd3]"
                >
                  {error}
                </motion.div>
              ) : (
                <>
                  <div className="flex items-end justify-between mb-2">
                    <span className="mono text-[10px] text-[var(--faint)] tracking-[0.12em]">
                      {running ? 'REAL ELAPSED TIME' : 'COMPLETED'}
                    </span>
                    <span className="mono text-[19px] text-[var(--accent-2)] font-semibold">
                      {running ? elapsedLabel(elapsed) : 'Done'}
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-[rgba(255,255,255,.06)] overflow-hidden mb-2">
                    {running ? (
                      <motion.div
                        className="h-full w-1/3 rounded-full bg-gradient-to-r from-transparent via-[#5eead4] to-transparent"
                        animate={reduced ? { x: 0 } : { x: ['-100%', '300%'] }}
                        transition={{ duration: 1.7, repeat: Infinity, ease: 'easeInOut' }}
                        style={{ boxShadow: '0 0 16px rgba(94,234,212,.45)' }}
                      />
                    ) : (
                      <motion.div
                        className="h-full w-full rounded-full bg-gradient-to-r from-[#0d9488] to-[#5eead4]"
                        initial={{ width: 0 }}
                        animate={{ width: '100%' }}
                        transition={{ duration: reduced ? 0 : 0.5, ease: EASE }}
                      />
                    )}
                  </div>
                  <p className="mono text-[9.5px] text-[var(--faint)] mb-5 leading-relaxed">
                    No progress percentage is shown — the backend does not report stage-level completion.
                    Results appear only when the real API response arrives.
                  </p>

                  <div className="flex flex-col gap-1.5">
                    {STAGES.map((s, i) => {
                      const Icon = s.icon
                      return (
                        <motion.div
                          key={s.label}
                          className={`flex items-center gap-3 rounded-xl px-3 py-2.5 border transition-colors duration-300 ${
                            done
                              ? 'border-transparent bg-[rgba(255,255,255,.025)]'
                              : 'border-transparent opacity-45'
                          }`}
                          initial={reduced ? false : { opacity: 0, x: 10 }}
                          animate={{ opacity: done ? 1 : 0.45, x: 0 }}
                          transition={transition(0.28, i * 0.04)}
                        >
                          <motion.span
                            className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                              done ? 'bg-[rgba(52,211,153,.16)] text-[var(--accent-2)]' : 'bg-[rgba(255,255,255,.05)] text-[var(--muted)]'
                            }`}
                          >
                            {done ? <Check size={14} /> : <Icon size={14} />}
                          </motion.span>
                          <div className="min-w-0">
                            <div className="text-[12.5px] font-medium">{s.label}</div>
                            <div className="text-[10.5px] text-[var(--muted)] truncate">{s.detail}</div>
                          </div>
                        </motion.div>
                      )
                    })}
                  </div>
                </>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
