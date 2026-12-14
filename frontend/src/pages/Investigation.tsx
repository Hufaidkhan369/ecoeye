import { useEffect, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, ExternalLink, FileText, ScanEye, MapPin, Clock } from 'lucide-react'
import { api, fmtDate } from '../api'
import { Badge, EmptyState, Panel, Skeleton } from '../components/UI'
import { EASE, transition } from '../lib/motion'

export default function Investigation() {
  const { id } = useParams()
  const [data, setData] = useState<any>(null)
  const [err, setErr] = useState('')
  const [loading, setLoading] = useState(true)
  const reduced = useReducedMotion()

  useEffect(() => {
    setLoading(true)
    api.detection(Number(id)).then(setData).catch((e) => setErr(e.message)).finally(() => setLoading(false))
  }, [id])

  if (err) {
    return <Panel className="p-5"><div className="text-[#fecdd3] text-[13px]">{err}</div></Panel>
  }
  if (loading || !data) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-32 w-full" />
        <div className="grid lg:grid-cols-[1.2fr_1fr] gap-4">
          <Skeleton className="h-[420px]" />
          <Skeleton className="h-[420px]" />
        </div>
      </div>
    )
  }

  const d = data.detection
  const obs = data.observation

  return (
    <div>
      <Link to="/dashboard" className="btn btn-ghost btn-sm mb-4"><ArrowLeft size={14} /> Back to dashboard</Link>

      <motion.div
        className="flex flex-wrap items-start justify-between gap-4 mb-5"
        initial={reduced ? false : { opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={transition(0.38)}
      >
        <div>
          <div className="kicker mb-2">Investigation report · #{d.id}</div>
          <h1 className="text-[28px] sm:text-[34px] font-semibold m-0">{d.label}</h1>
          <div className="flex flex-wrap gap-2 mt-3">
            <Badge level={d.risk}>{d.risk} risk</Badge>
            <span className="badge badge-info">{(d.confidence * 100).toFixed(1)}% confidence</span>
            <span className="badge badge-neutral">{d.status}</span>
          </div>
        </div>
        <div className="flex gap-2 flex-wrap">
          <a className="btn btn-sm" href={`https://www.openstreetmap.org/?mlat=${d.lat}&mlon=${d.lon}#map=14/${d.lat}/${d.lon}`} target="_blank" rel="noreferrer">
            <ExternalLink size={13} /> OpenStreetMap
          </a>
          <a className="btn btn-sm" href={`https://www.google.com/maps/search/?api=1&query=${d.lat},${d.lon}`} target="_blank" rel="noreferrer">
            <ExternalLink size={13} /> Google Maps
          </a>
        </div>
      </motion.div>

      <div className="grid lg:grid-cols-[1.2fr_1fr] gap-4 items-start">
        <div className="flex flex-col gap-4">
          <Panel className="p-5">
            <div className="font-semibold text-[14px] mb-4 flex items-center gap-2"><ScanEye size={16} className="text-[var(--accent-2)]" /> Satellite evidence</div>
            {obs?.thumbnail ? (
              <motion.img
                src={obs.thumbnail}
                alt="Real Sentinel-2 scene"
                className="w-full rounded-xl border border-[var(--line)] max-h-[400px] object-cover"
                initial={reduced ? false : { opacity: 0, scale: 1.02 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.6, ease: EASE }}
              />
            ) : (
              <EmptyState icon={<ScanEye size={24} />} title="No preview available" description="The observation record is still available below." />
            )}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 mt-4">
              {[
                ['Source', 'Sentinel-2 L2A'],
                ['Capture date', obs?.capture_date ?? '—'],
                ['Cloud cover', obs?.cloud_cover != null ? `${obs.cloud_cover}%` : '—'],
                ['Resolution', '10 m'],
              ].map(([k, v]) => (
                <div key={k} className="panel-soft p-3">
                  <div className="text-[10px] text-[var(--muted)]">{k}</div>
                  <div className="text-[12px] font-semibold mt-1.5">{v}</div>
                </div>
              ))}
            </div>
            {obs?.item_id && <div className="mono text-[10px] text-[var(--faint)] mt-3">Scene ID: {obs.item_id}</div>}
          </Panel>

          <Panel className="p-5">
            <div className="font-semibold text-[14px] mb-3">Why this was flagged</div>
            <p className="m-0 leading-[1.85] text-[#d5e5df] text-[13px]">{d.explanation}</p>
            <div className="panel-soft mt-4">
              <div className="p-4">
                <div className="kicker mb-3">Signals from real image analysis</div>
                <div className="grid sm:grid-cols-3 gap-x-5 gap-y-2">
                  {Object.entries(d.signals ?? {}).map(([k, v], i) => (
                    <motion.div
                      key={k}
                      className="border-b border-[var(--line)] py-2"
                      initial={reduced ? false : { opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={transition(0.28, i * 0.03)}
                    >
                      <div className="text-[10px] text-[var(--muted)]">{k}</div>
                      <div className="mono text-[11px] mt-1">{String(v)}</div>
                    </motion.div>
                  ))}
                </div>
              </div>
            </div>
            <p className="text-[10px] text-[var(--faint)] mt-4 mb-0 leading-relaxed">{data.model_note}</p>
          </Panel>
        </div>

        <div className="flex flex-col gap-4">
          <Panel className="p-5">
            <div className="font-semibold text-[14px] mb-3">Detection summary</div>
            {[
              ['Location', `${Number(d.lat).toFixed(5)}, ${Number(d.lon).toFixed(5)}`],
              ['Estimated area', `${d.area_ha} ha (heuristic)`],
              ['Confidence', `${(d.confidence * 100).toFixed(1)}%`],
              ['Risk level', d.risk],
              ['Status', d.status],
              ['First seen', fmtDate(d.first_seen)],
              ['Last seen', fmtDate(d.last_seen)],
              ['Model', d.model_version],
            ].map(([k, v], i) => (
              <motion.div
                key={k}
                className="flex justify-between gap-4 py-2.5 border-b border-[var(--line)] text-[12.5px] last:border-0"
                initial={reduced ? false : { opacity: 0, x: 8 }}
                animate={{ opacity: 1, x: 0 }}
                transition={transition(0.26, i * 0.03)}
              >
                <span className="text-[var(--muted)]">{k}</span>
                <span className="text-right mono text-[11.5px]">{v}</span>
              </motion.div>
            ))}
          </Panel>

          <Panel className="p-5">
            <div className="font-semibold text-[14px] mb-3 flex items-center gap-2"><FileText size={15} className="text-[var(--accent-2)]" /> Recommended actions</div>
            <ul className="m-0 pl-[18px] text-[#d5e5df] leading-[1.9] text-[12.5px]">
              <li>Field verification by municipal / environment team.</li>
              <li>Compare with historical imagery in the Change Lab.</li>
              <li>Check proximity to water bodies and settlements using OSM links.</li>
              <li>If confirmed, document with geo-tagged photos via a Community report.</li>
            </ul>
          </Panel>

          <Panel className="p-5">
            <div className="font-semibold text-[14px] mb-3 flex items-center gap-2"><Clock size={15} className="text-[var(--accent-2)]" /> Zone history</div>
            {(data.history ?? []).length === 0 ? (
              <div className="text-[12px] text-[var(--muted)]">No prior detections in this zone.</div>
            ) : (
              <div className="flex flex-col gap-2">
                {data.history.map((h: any, i: number) => (
                  <motion.div key={h.id} initial={reduced ? false : { opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} transition={transition(0.26, i * 0.04)}>
                    <Link to={`/investigation/${h.id}`} className="flex items-center justify-between gap-3 rounded-xl border border-[var(--line)] bg-[rgba(255,255,255,.02)] px-3 py-2.5 no-underline text-[12px] text-[inherit] hover:border-[rgba(94,234,212,.3)]">
                      <span className="flex items-center gap-2"><MapPin size={12} className="text-[var(--accent-2)]" /> #{h.id} · {fmtDate(h.last_seen)}</span>
                      <span className="mono text-[10.5px] text-[var(--muted)]">{h.area_ha} ha · {(h.confidence * 100).toFixed(0)}%</span>
                    </Link>
                  </motion.div>
                ))}
              </div>
            )}
          </Panel>
        </div>
      </div>

      <AnimatePresence>{/* reserved for future report actions */}</AnimatePresence>
    </div>
  )
}
