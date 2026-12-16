import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ArrowLeft, CalendarClock, Cpu, ShieldCheck, Crosshair } from 'lucide-react'
import { api, fmtDate, riskColor } from '../api'
import { Badge, Panel, SectionHeader, Skeleton } from '../components/UI'
import { stagger, fadeUp, transition } from '../lib/motion'

export default function Investigation() {
  const { id } = useParams()
  const [data, setData] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [err, setErr] = useState('')

  useEffect(() => {
    ;(async () => {
      try { setData(await api.detection(Number(id))) }
      catch (e: any) { setErr(e.message) }
      finally { setLoading(false) }
    })()
  }, [id])

  if (loading) return <div className="space-y-4"><Skeleton className="h-10 w-64" /><Skeleton className="h-72 w-full" /></div>
  if (err || !data) return <Panel className="p-8 text-[var(--danger)]">Could not load investigation: {err || 'not found'}</Panel>

  const d = data.detection
  const obs = data.observation
  const prob = d?.signals?.ai_dump_probability
  const pred = typeof prob === 'number' ? (prob >= 0.5 ? 'Likely illegal dumping (screening)' : 'Unlikely illegal dumping (screening)') : 'Screening result'

  return (
    <div>
      <SectionHeader
        kicker="Investigation dossier"
        title={`Detection #${d.id}`}
        description={`${d.label} - ${d.lat.toFixed(4)}, ${d.lon.toFixed(4)}. Screening output only; field verification required before any enforcement claim.`}
        action={<Link to="/map" className="btn btn-sm"><ArrowLeft size={14} /> Back to map</Link>}
      />

      <motion.div className="grid md:grid-cols-2 xl:grid-cols-4 gap-3" variants={stagger()} initial="initial" animate="animate">
        {[
          { icon: <ShieldCheck size={16} />, label: 'Risk / confidence', value: `${d.risk} - ${(d.confidence * 100).toFixed(1)}%` },
          { icon: <Cpu size={16} />, label: 'AI illegal-dumping probability', value: typeof prob === 'number' ? `${(prob * 100).toFixed(1)}%` : 'n/a' },
          { icon: <Crosshair size={16} />, label: 'Estimated area', value: `${d.area_ha} ha` },
          { icon: <CalendarClock size={16} />, label: 'Last observed', value: fmtDate(d.last_seen) },
        ].map((c) => (
          <motion.div key={c.label} variants={fadeUp}>
            <Panel className="p-4">
              <div className="flex items-center gap-2 text-[var(--muted)] text-[11px] mb-2"><span className="text-[var(--accent)]">{c.icon}</span>{c.label}</div>
              <div className="font-display text-[22px] font-bold">{c.value}</div>
            </Panel>
          </motion.div>
        ))}
      </motion.div>

      <div className="grid xl:grid-cols-[1.1fr_.9fr] gap-4 mt-5 items-start">
        <Panel className="p-5">
          <div className="flex items-center justify-between gap-3 mb-4">
            <div className="font-semibold">Satellite observation</div>
            <div className="flex items-center gap-2">
              <Badge level={d.risk} />
              <span className={`badge ${typeof prob === 'number' && prob >= 0.5 ? 'badge-high' : 'badge-low'}`}>{pred}</span>
            </div>
          </div>
          {obs?.thumbnail ? (
            <motion.img
              src={obs.thumbnail}
              alt="Sentinel-2 observation"
              className="w-full max-h-[420px] object-cover rounded-xl border border-[var(--line)]"
              initial={{ opacity: 0, scale: 1.02 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={transition(0.45)}
            />
          ) : (
            <div className="h-[260px] rounded-xl border border-[var(--line)] bg-[rgba(255,255,255,.02)] flex items-center justify-center text-[var(--muted)]">No scene preview available</div>
          )}
          {obs?.item_id && <div className="mono text-[10px] text-[var(--faint)] mt-3">Scene ID: {obs.item_id}</div>}
          <div className="mt-5">
            <div className="kicker mb-2">Model explanation</div>
            <p className="m-0 leading-[1.85] text-[#d5e5df] text-[13px]">{d.explanation}</p>
          </div>
          <div className="mt-5">
            <div className="kicker mb-3">Signals / AI features</div>
            <div className="grid sm:grid-cols-2 gap-2">
              {Object.entries(d.signals ?? {}).map(([k, v], i) => (
                <motion.div
                  key={k}
                  className="flex justify-between gap-3 rounded-lg border border-[var(--line)] bg-[rgba(255,255,255,.02)] px-3 py-2"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={transition(0.25, i * 0.02)}
                >
                  <span className="text-[11px] text-[var(--muted)]">{k}</span>
                  <span className="mono text-[11px]">{typeof v === 'number' ? v.toFixed(4) : String(v)}</span>
                </motion.div>
              ))}
            </div>
            <p className="text-[10px] text-[var(--faint)] mt-4 mb-0 leading-relaxed">{data.model_note}</p>
          </div>
        </Panel>

        <div className="flex flex-col gap-4">
          <Panel className="p-5">
            <div className="kicker mb-3">Detection record</div>
            <div className="space-y-2 text-[12.5px]">
              {[
                ['Prediction', pred],
                ['AI probability', typeof prob === 'number' ? `${(prob * 100).toFixed(1)}%` : 'n/a'],
                ['Confidence', `${(d.confidence * 100).toFixed(1)}%`],
                ['Risk', d.risk],
                ['Status', d.status],
                ['Area (est.)', `${d.area_ha} ha`],
                ['Coordinates', `${d.lat.toFixed(5)}, ${d.lon.toFixed(5)}`],
                ['Model', d.model_version],
                ['First seen', fmtDate(d.first_seen)],
                ['Last seen', fmtDate(d.last_seen)],
              ].map(([k, v]) => (
                <div key={k} className="flex justify-between gap-4 border-b border-[var(--line)] pb-2">
                  <span className="text-[var(--muted)]">{k}</span>
                  <span className="text-right">{v}</span>
                </div>
              ))}
            </div>
            <p className="text-[10px] text-[#fbbf24]/80 mt-4 mb-0 leading-relaxed">This is an AI screening prediction from satellite signals. It is not proof of illegal dumping. Verify on-site and with local authorities.</p>
          </Panel>

          <Panel className="p-5">
            <div className="kicker mb-3">Observation metadata</div>
            {obs ? (
              <div className="space-y-2 text-[12.5px]">
                {[
                  ['Source', obs.source],
                  ['Scene date', obs.capture_date],
                  ['Cloud cover', `${obs.cloud_cover}%`],
                  ['Resolution', `${obs.resolution_m} m`],
                  ['Item ID', obs.item_id],
                ].map(([k, v]) => (
                  <div key={k} className="flex justify-between gap-4 border-b border-[var(--line)] pb-2">
                    <span className="text-[var(--muted)]">{k}</span>
                    <span className="text-right mono text-[10.5px] break-all">{String(v ?? 'n/a')}</span>
                  </div>
                ))}
              </div>
            ) : <div className="text-[var(--muted)] text-[12px]">No observation record.</div>}
          </Panel>

          <Panel className="p-5">
            <div className="kicker mb-3">Location history</div>
            <div className="space-y-2 max-h-[260px] overflow-y-auto pr-1">
              {(data.history || []).slice(0, 12).map((h: any) => (
                <Link key={h.id} to={`/investigation/${h.id}`} className={`block rounded-lg border px-3 py-2 no-underline ${h.id === d.id ? 'border-[rgba(94,234,212,.35)] bg-[rgba(52,211,153,.08)]' : 'border-[var(--line)] bg-[rgba(255,255,255,.02)]'}`}>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[12px] text-[var(--text)]">#{h.id} - {fmtDate(h.last_seen)}</span>
                    <span className="text-[10px]" style={{ color: riskColor(h.risk) }}>{h.risk}</span>
                  </div>
                  <span className="mono text-[10.5px] text-[var(--muted)]">{h.area_ha} ha - {(h.confidence * 100).toFixed(0)}%</span>
                </Link>
              ))}
              {(!data.history || data.history.length === 0) && <div className="text-[12px] text-[var(--muted)]">No prior detections.</div>}
            </div>
          </Panel>
        </div>
      </div>
    </div>
  )
}
