import { useCallback, useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { Link } from 'react-router-dom'
import { Bell, CheckCheck, Eye, BellRing, X, ArrowRight } from 'lucide-react'
import { api, fmtDate, riskColor } from '../api'
import { Badge, EmptyState, Panel, SectionHeader, Skeleton } from '../components/UI'
import { EASE, transition } from '../lib/motion'

export default function Alerts() {
  const [alerts, setAlerts] = useState<any[]>([])
  const [filter, setFilter] = useState('All')
  const [loading, setLoading] = useState(true)
  const [toast, setToast] = useState<any>(null)
  const knownIds = useRef<Set<number>>(new Set())
  const firstLoad = useRef(true)
  const reduced = useReducedMotion()

  const load = useCallback(async () => {
    try {
      const p: any = {}
      if (filter !== 'All') p.severity = filter
      const r = await api.alerts(p)
      const next = r.alerts || []
      if (!firstLoad.current) {
        const fresh = next.find((a: any) => !knownIds.current.has(a.id))
        if (fresh) {
          setToast(fresh)
          window.setTimeout(() => setToast(null), 6500)
        }
      }
      knownIds.current = new Set(next.map((a: any) => a.id))
      setAlerts(next)
      firstLoad.current = false
    } catch {
      /* keep existing state */
    } finally {
      setLoading(false)
    }
  }, [filter])

  useEffect(() => {
    load()
    const id = window.setInterval(load, 45000)
    return () => window.clearInterval(id)
  }, [load])

  const mark = async (id: number, patch: any) => {
    await api.updateAlert(id, patch)
    load()
  }
  const markAll = async () => {
    await api.markAllRead()
    load()
  }

  return (
    <div>
      <SectionHeader
        kicker="Alert center"
        title="Alerts & Notifications"
        description="Generated from real satellite analyses. Deduplication prevents repeat alerts for unchanged observations."
        action={
          <>
            <select className="input !w-[150px]" value={filter} onChange={(e) => setFilter(e.target.value)}>
              {['All', 'Critical', 'High', 'Medium', 'Low'].map((s) => <option key={s}>{s}</option>)}
            </select>
            <button className="btn btn-sm" onClick={markAll}><CheckCheck size={14} /> Mark all read</button>
          </>
        }
      />

      <Panel className="!p-0">
        {loading && <div className="p-5 space-y-3">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-24 w-full" />)}</div>}
        {!loading && alerts.length === 0 && (
          <EmptyState icon={<Bell size={27} />} title="No alerts yet" description="Run a scan or analysis to generate evidence-backed alerts." />
        )}
        <div className="divide-y divide-[var(--line)]">
          <AnimatePresence initial={false}>
            {alerts.map((a, i) => (
              <motion.div
                key={a.id}
                layout
                className="grid grid-cols-1 lg:grid-cols-[130px_minmax(0,1fr)_170px] gap-4 p-5"
                initial={reduced ? false : { opacity: 0, y: 14 }}
                animate={{ opacity: a.read ? 0.72 : 1, y: 0 }}
                exit={{ opacity: 0, x: -12 }}
                transition={transition(0.32, Math.min(i, 6) * 0.04)}
                style={{ borderLeft: `2px solid ${a.severity === 'Critical' ? riskColor('critical') : a.severity === 'High' ? riskColor('high') : 'transparent'}` }}
              >
                <div className="flex lg:block items-center gap-3">
                  <Badge level={a.severity} />
                  <div className="mono text-[10px] text-[var(--muted)] lg:mt-3">{fmtDate(a.created_at)}</div>
                </div>
                <div className="min-w-0">
                  <div className="font-semibold text-[14px]">{a.title}</div>
                  <p className="text-[12px] leading-[1.8] text-[#b7ccc4] mt-1.5 mb-2.5">{a.reason}</p>
                  <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-[11px] text-[var(--muted)]">
                    <span>Location: <b className="text-[#d7e7e1] font-medium">{a.location || `${Number(a.lat).toFixed(3)}, ${Number(a.lon).toFixed(3)}`}</b></span>
                    <span>Area: <b className="text-[#d7e7e1] font-medium">{a.area_ha} ha</b></span>
                    {a.change_pct != null && <span>Change: <b className="text-[#d7e7e1] font-medium">{a.change_pct}%</b></span>}
                    <span>Confidence: <b className="text-[#d7e7e1] font-medium">{(a.confidence * 100).toFixed(0)}%</b></span>
                  </div>
                  <div className="text-[11.5px] text-[#86c9b3] mt-2.5">Recommended: {a.recommended_action}</div>
                  {a.evidence?.thumbnail && (
                    <motion.img
                      src={a.evidence.thumbnail}
                      alt="Satellite evidence"
                      className="w-[240px] h-[126px] object-cover rounded-xl border border-[var(--line)] mt-3"
                      whileHover={{ scale: 1.02 }}
                      transition={transition(0.3)}
                    />
                  )}
                </div>
                <div className="flex flex-wrap lg:justify-end gap-2 items-start">
                  {!a.read && <button className="btn btn-sm" onClick={() => mark(a.id, { read: true })}>Mark read</button>}
                  {!a.investigated && (
                    <button className="btn btn-sm" onClick={() => mark(a.id, { investigated: true, read: true })}>
                      <Eye size={13} /> Investigated
                    </button>
                  )}
                  {a.investigated && <span className="badge badge-low">Investigated</span>}
                  {a.detection_id && (
                    <Link to={`/investigation/${a.detection_id}`} className="btn btn-primary btn-sm">
                      Open report <ArrowRight size={13} />
                    </Link>
                  )}
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      </Panel>

      {/* Real new-alert notification */}
      <AnimatePresence>
        {toast && (
          <motion.div
            className="fixed bottom-5 right-5 z-[900] w-[min(360px,calc(100vw-32px))] panel !p-4 border-[rgba(94,234,212,.3)]"
            initial={reduced ? false : { opacity: 0, y: 24, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduced ? { opacity: 0 } : { opacity: 0, y: 14, scale: 0.96 }}
            transition={{ duration: reduced ? 0 : 0.34, ease: EASE }}
          >
            <div className="flex items-start gap-3">
              <motion.div
                className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 bg-[rgba(52,211,153,.14)] text-[var(--accent-2)]"
                animate={reduced ? {} : { scale: [1, 1.1, 1] }}
                transition={{ duration: 1.8, repeat: Infinity }}
              >
                <BellRing size={16} />
              </motion.div>
              <div className="min-w-0 flex-1">
                <div className="mono text-[9px] tracking-[0.16em] text-[var(--accent-2)]">NEW ALERT RECEIVED</div>
                <div className="font-semibold text-[13px] mt-1.5">{toast.title}</div>
                <div className="text-[11px] text-[var(--muted)] mt-1">{toast.location} · {fmtDate(toast.created_at)}</div>
                {toast.detection_id && (
                  <Link to={`/investigation/${toast.detection_id}`} className="btn btn-primary btn-sm w-full mt-3" onClick={() => setToast(null)}>
                    Investigate <ArrowRight size={13} />
                  </Link>
                )}
              </div>
              <button className="icon-btn !w-7 !h-7" onClick={() => setToast(null)} aria-label="Dismiss"><X size={13} /></button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
