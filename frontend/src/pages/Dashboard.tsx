import { useEffect, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { Link } from 'react-router-dom'
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  CartesianGrid,
} from 'recharts'
import {
  MapPinned,
  Satellite,
  ScanEye,
  AlertTriangle,
  Activity,
  ShieldCheck,
  ArrowUpRight,
  RefreshCw,
  Radar,
  BellRing,
} from 'lucide-react'
import { api, fmtDate, riskColor } from '../api'
import { Badge, EmptyState, Panel, SectionHeader, Skeleton, StatCard } from '../components/UI'
import ScanOverlay from '../components/ScanOverlay'
import { transition } from '../lib/motion'

const COLORS: Record<string, string> = {
  Critical: '#f43f5e',
  High: '#fb923c',
  Medium: '#fbbf24',
  Low: '#34d399',
}

export default function Dashboard() {
  const [stats, setStats] = useState<any>(null)
  const [alerts, setAlerts] = useState<any[]>([])
  const [err, setErr] = useState('')
  const [loading, setLoading] = useState(true)
  const [scanOpen, setScanOpen] = useState(false)
  const [scanRunning, setScanRunning] = useState(false)
  const [scanError, setScanError] = useState('')
  const [scanMsg, setScanMsg] = useState('')
  const reduced = useReducedMotion()

  const load = async () => {
    setLoading(true)
    setErr('')
    try {
      const [s, a] = await Promise.all([api.stats(), api.alerts({})])
      setStats(s)
      setAlerts((a.alerts || []).slice(0, 5))
    } catch (e: any) {
      setErr(e.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  const scan = async () => {
    setScanOpen(true)
    setScanRunning(true)
    setScanError('')
    setScanMsg('')
    try {
      const r = await api.scanGrid({ country: 'India', step_km: 220, limit: 12, max_cloud: 70, min_confidence: 0.45 })
      const msg = `Scanned ${r.scanned} real Sentinel-2 locations. ${r.candidates?.length || 0} candidate(s) found. ${r.errors?.length ? `${r.errors.length} failed.` : ''}`
      setScanMsg(msg)
      await load()
      window.setTimeout(() => setScanOpen(false), 1600)
    } catch (e: any) {
      setScanError(e.message)
    } finally {
      setScanRunning(false)
    }
  }

  const t = stats?.totals ?? {}
  const byRisk = Object.entries(stats?.by_risk ?? {}).map(([name, value]) => ({ name, value: value as number }))
  const timeline = (stats?.timeline ?? []).slice(-12)

  const metrics = [
    { label: 'Monitored zones', value: t.monitored_zones ?? 0, icon: MapPinned, accent: '#5eead4' },
    { label: 'Satellite observations', value: t.satellite_observations ?? 0, icon: Satellite, accent: '#38bdf8' },
    { label: 'Potential detections', value: t.detections ?? 0, icon: ScanEye, accent: '#34d399' },
    { label: 'High priority', value: t.high_priority ?? 0, icon: AlertTriangle, accent: '#fb923c' },
    { label: 'Est. affected area', value: `${(t.total_estimated_area_ha ?? 0).toLocaleString()}`, suffix: 'ha', icon: Activity, accent: '#fbbf24' },
    { label: 'Needs verification', value: t.requires_verification ?? 0, icon: ShieldCheck, accent: '#a78bfa' },
  ]

  return (
    <div>
      <SectionHeader
        kicker="Command center"
        title="Environmental Intelligence Dashboard"
        description="Real Sentinel-2 observations and transparent spectral screening. Every metric below comes from this system's own database."
        action={
          <>
            <button className="btn btn-sm" onClick={load} disabled={loading}>
              <motion.span animate={loading && !reduced ? { rotate: 360 } : { rotate: 0 }} transition={{ duration: 1, repeat: loading ? Infinity : 0, ease: 'linear' }}>
                <RefreshCw size={14} />
              </motion.span>
              Refresh
            </button>
            <button className="btn btn-primary btn-sm" onClick={scan} disabled={scanRunning}>
              <Radar size={14} /> Scan India (real Sentinel-2)
            </button>
          </>
        }
      />

      <AnimatePresence>
        {scanMsg && (
          <motion.div
            className="mb-4 rounded-xl border border-[rgba(94,234,212,.28)] bg-[rgba(52,211,153,.08)] px-4 py-3 text-[12.5px] text-[#bfe9d8]"
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
          >
            {scanMsg}
          </motion.div>
        )}
        {err && (
          <motion.div
            className="mb-4 rounded-xl border border-[rgba(244,63,94,.3)] bg-[rgba(244,63,94,.08)] px-4 py-3 text-[12.5px] text-[#fecdd3]"
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
          >
            Error: {err} â€” is the backend running?
          </motion.div>
        )}
      </AnimatePresence>

      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3 sm:gap-4 mb-5">
        {metrics.map((m, i) => {
          const Icon = m.icon
          return (
            <StatCard
              key={m.label}
              label={m.label}
              value={loading ? 0 : m.value}
              suffix={m.suffix}
              icon={<Icon size={16} />}
              accent={m.accent}
              loading={loading}
              index={i}
            />
          )
        })}
      </div>

      <div className="grid xl:grid-cols-[1.6fr_1fr] gap-4 mb-4">
        <Panel className="p-5">
          <div className="flex items-start justify-between gap-4 mb-4">
            <div>
              <div className="font-semibold text-[14px]">Detection timeline</div>
              <div className="text-[11px] text-[var(--muted)] mt-1">Estimated area by observation date Â· real records</div>
            </div>
            <span className="badge badge-info">{timeline.length} points</span>
          </div>
          {loading ? (
            <Skeleton className="h-[260px] w-full" />
          ) : timeline.length === 0 ? (
            <EmptyState
              icon={<Activity size={28} />}
              title="No detections yet"
              description="Run a real Sentinel-2 sample scan to fetch imagery and populate the timeline."
            />
          ) : (
            <motion.div
              className="h-[260px]"
              initial={reduced ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={transition(0.5, 0.1)}
            >
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={timeline} margin={{ top: 10, right: 8, left: -18, bottom: 0 }}>
                  <defs>
                    <linearGradient id="ecoArea" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#34d399" stopOpacity={0.38} />
                      <stop offset="100%" stopColor="#34d399" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 5" stroke="rgba(148,190,182,.12)" vertical={false} />
                  <XAxis dataKey="date" tick={{ fill: '#7f9a91', fontSize: 10 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: '#7f9a91', fontSize: 10 }} axisLine={false} tickLine={false} />
                  <Tooltip
                    contentStyle={{ background: 'rgba(13,22,29,.96)', border: '1px solid var(--line-strong)', borderRadius: 12, color: 'var(--text)' }}
                    labelStyle={{ color: 'var(--muted)', fontSize: 11 }}
                  />
                  <Area
                    type="monotone"
                    dataKey="area_ha"
                    stroke="#34d399"
                    fill="url(#ecoArea)"
                    strokeWidth={2}
                    name="Area (ha)"
                    animationDuration={reduced ? 0 : 900}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </motion.div>
          )}
        </Panel>

        <Panel className="p-5">
          <div className="font-semibold text-[14px]">Risk distribution</div>
          <div className="text-[11px] text-[var(--muted)] mt-1 mb-3">By screening risk level</div>
          {loading ? (
            <Skeleton className="h-[260px] w-full" />
          ) : byRisk.every((b) => b.value === 0) ? (
            <EmptyState icon={<ScanEye size={26} />} title="No data yet" description="Risk levels appear after real analyses." />
          ) : (
            <div className="h-[260px] flex items-center">
              <div className="w-[58%] h-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={byRisk}
                      dataKey="value"
                      nameKey="name"
                      innerRadius={58}
                      outerRadius={88}
                      paddingAngle={3}
                      stroke="none"
                      animationDuration={reduced ? 0 : 850}
                    >
                      {byRisk.map((e) => <Cell key={e.name} fill={COLORS[e.name] ?? '#5eead4'} />)}
                    </Pie>
                    <Tooltip contentStyle={{ background: 'rgba(13,22,29,.96)', border: '1px solid var(--line-strong)', borderRadius: 12 }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="flex-1 min-w-[110px]">
                {byRisk.map((b, i) => (
                  <motion.div
                    key={b.name}
                    className="flex items-center gap-2 text-[12px] mb-2.5"
                    initial={reduced ? false : { opacity: 0, x: 8 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={transition(0.3, 0.15 + i * 0.06)}
                  >
                    <span className="w-2 h-2 rounded-sm" style={{ background: COLORS[b.name] }} />
                    {b.name}
                    <span className="ml-auto text-[var(--muted)] mono">{b.value}</span>
                  </motion.div>
                ))}
              </div>
            </div>
          )}
        </Panel>
      </div>

      <div className="grid lg:grid-cols-2 gap-4">
        <Panel className="p-5">
          <div className="flex items-center justify-between gap-3 mb-3">
            <div>
              <div className="font-semibold text-[14px]">Recent detections</div>
              <div className="text-[11px] text-[var(--muted)] mt-1">Latest screening results</div>
            </div>
            <Link to="/map" className="btn btn-ghost btn-sm">View map <ArrowUpRight size={13} /></Link>
          </div>
          {loading ? (
            <div className="space-y-2">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-12 w-full" />)}</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="data-table">
                <thead><tr><th>Location</th><th>Risk</th><th>Area</th><th>Conf.</th><th>Date</th></tr></thead>
                <tbody>
                  {(stats?.recent_detections ?? []).length === 0 && (
                    <tr><td colSpan={5} className="text-[var(--muted)] py-6">No detections yet.</td></tr>
                  )}
                  {(stats?.recent_detections ?? []).map((d: any, i: number) => (
                    <motion.tr
                      key={d.id}
                      initial={reduced ? false : { opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={transition(0.3, i * 0.04)}
                    >
                      <td>
                        <Link to={`/investigation/${d.id}`} className="text-[#bfe9d8] no-underline font-medium">
                          {d.label} #{d.id}
                        </Link>
                        <div className="mono text-[10px] text-[var(--muted)] mt-1">{Number(d.lat).toFixed(3)}, {Number(d.lon).toFixed(3)}</div>
                      </td>
                      <td><Badge level={d.risk} /></td>
                      <td className="mono">{d.area_ha} ha</td>
                      <td className="mono">{(d.confidence * 100).toFixed(0)}%</td>
                      <td className="text-[var(--muted)] text-[12px]">{fmtDate(d.last_seen)}</td>
                    </motion.tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Panel>

        <Panel className="p-5">
          <div className="flex items-center justify-between gap-3 mb-4">
            <div>
              <div className="font-semibold text-[14px]">Alert feed</div>
              <div className="text-[11px] text-[var(--muted)] mt-1">Generated from real analyses</div>
            </div>
            <Link to="/alerts" className="btn btn-ghost btn-sm">All alerts <ArrowUpRight size={13} /></Link>
          </div>
          {loading ? (
            <div className="space-y-2">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-16 w-full" />)}</div>
          ) : alerts.length === 0 ? (
            <EmptyState icon={<BellRing size={24} />} title="No alerts yet" description="Run an analysis to generate evidence-backed alerts." />
          ) : (
            <div className="flex flex-col gap-2">
              {alerts.map((a, i) => (
                <motion.div
                  key={a.id}
                  className="rounded-xl border border-[var(--line)] bg-[rgba(255,255,255,.02)] p-3 flex gap-3"
                  initial={reduced ? false : { opacity: 0, x: 12 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={transition(0.3, i * 0.05)}
                  whileHover={{ x: 3, borderColor: `${riskColor(a.severity)}55` }}
                >
                  <div className="mt-0.5"><Badge level={a.severity} /></div>
                  <div className="min-w-0">
                    <div className="text-[13px] font-medium">{a.title}</div>
                    <div className="text-[11px] text-[var(--muted)] mt-1">{a.location} Â· {fmtDate(a.created_at)}</div>
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </Panel>
      </div>

      <p className="text-[10.5px] text-[var(--faint)] mt-5 leading-relaxed">
        Model: {stats?.model_version ?? "ecoeye-illegal-dump-ml-v1"} ? AI screening over real Sentinel-2 pixels/features. Predicts likely/unlikely illegal dumping (screening only), not legal proof or field confirmation.
      </p>

      <ScanOverlay
        open={scanOpen}
        running={scanRunning}
        error={scanError}
        onClose={() => setScanOpen(false)}
        context="Scanning real Sentinel-2 sample locations (no hardcoded sites)"
      />
    </div>
  )
}
