import { useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { GitCompareArrows, AlertTriangle, Play, CalendarDays } from 'lucide-react'
import { api } from '../api'
import { Badge, EmptyState, Panel, SectionHeader, Skeleton, StatCard } from '../components/UI'
import ComparisonSlider from '../components/ComparisonSlider'
import ScanOverlay from '../components/ScanOverlay'
import { transition } from '../lib/motion'

const PRESETS = [
  { name: 'Ghazipur Landfill, Delhi', lat: 28.6245, lon: 77.3278, country: 'India', region: 'Delhi' },
  { name: 'Bhalswa Landfill, Delhi', lat: 28.7394, lon: 77.1577, country: 'India', region: 'Delhi' },
  { name: 'Deonar Dumping Ground, Mumbai', lat: 19.0711, lon: 72.9253, country: 'India', region: 'Mumbai' },
  { name: 'Olusosun Dumpsite, Lagos', lat: 6.5938, lon: 3.3815, country: 'Nigeria', region: 'Lagos' },
]

export default function Compare() {
  const today = new Date().toISOString().slice(0, 10)
  const lastYear = new Date(Date.now() - 365 * 24 * 3600 * 1000).toISOString().slice(0, 10)
  const [lat, setLat] = useState('28.6245')
  const [lon, setLon] = useState('77.3278')
  const [name, setName] = useState('Ghazipur Landfill, Delhi')
  const [before, setBefore] = useState(lastYear)
  const [after, setAfter] = useState(today)
  const [loading, setLoading] = useState(false)
  const [err, setErr] = useState('')
  const [res, setRes] = useState<any>(null)
  const [scanOpen, setScanOpen] = useState(false)
  const [scanError, setScanError] = useState('')
  const reduced = useReducedMotion()

  const run = async (e: any) => {
    e.preventDefault()
    setLoading(true)
    setErr('')
    setRes(null)
    setScanOpen(true)
    setScanError('')
    try {
      const r = await api.compare({ lat: parseFloat(lat), lon: parseFloat(lon), before, after, name, known: true })
      setRes(r)
      window.setTimeout(() => setScanOpen(false), 1200)
    } catch (e: any) {
      setErr(e.message)
      setScanError(e.message)
    } finally {
      setLoading(false)
    }
  }

  const changePct = Number(res?.change?.change_pct ?? 0)

  return (
    <div>
      <SectionHeader
        kicker="Change detection lab"
        title="Satellite Change Detection"
        description="Compare two real Sentinel-2 observations of the same location. EcoEye fetches actual Copernicus / ESA imagery and runs transparent spectral screening on both dates."
      />

      <div className="grid xl:grid-cols-[350px_minmax(0,1fr)] gap-4 items-start">
        <Panel className="p-5">
          <div className="font-semibold text-[14px] mb-4 flex items-center gap-2">
            <GitCompareArrows size={16} className="text-[var(--accent-2)]" /> Comparison setup
          </div>
          <form onSubmit={run} className="flex flex-col gap-3.5">
            <label className="field">
              Preset location
              <select
                className="input"
                value={name}
                onChange={(e) => {
                  const p = PRESETS.find((x) => x.name === e.target.value)
                  if (p) {
                    setName(p.name)
                    setLat(String(p.lat))
                    setLon(String(p.lon))
                  }
                }}
              >
                {PRESETS.map((p) => <option key={p.name} value={p.name}>{p.name}</option>)}
                <option value={name}>Custom</option>
              </select>
            </label>
            <label className="field">Location name<input className="input" value={name} onChange={(e) => setName(e.target.value)} /></label>
            <div className="grid grid-cols-2 gap-3">
              <label className="field">Latitude<input className="input" value={lat} onChange={(e) => setLat(e.target.value)} /></label>
              <label className="field">Longitude<input className="input" value={lon} onChange={(e) => setLon(e.target.value)} /></label>
            </div>
            <label className="field">Before date
              <div className="relative">
                <CalendarDays size={14} className="absolute left-3 top-3 text-[var(--muted)]" />
                <input className="input !pl-9" type="date" value={before} onChange={(e) => setBefore(e.target.value)} />
              </div>
            </label>
            <label className="field">After date
              <div className="relative">
                <CalendarDays size={14} className="absolute left-3 top-3 text-[var(--muted)]" />
                <input className="input !pl-9" type="date" value={after} onChange={(e) => setAfter(e.target.value)} />
              </div>
            </label>
            <motion.button className="btn btn-primary w-full mt-1" type="submit" disabled={loading} whileTap={{ scale: 0.985 }}>
              <Play size={14} /> {loading ? 'Fetching real imagery…' : 'Run comparison'}
            </motion.button>
          </form>
          <p className="text-[10px] text-[var(--faint)] mt-4 leading-relaxed mb-0">
            Nearest available Sentinel-2 L2A scene within ±45 days of each date. Cloud-aware selection. Change values are heuristic estimates.
          </p>
        </Panel>

        <div className="flex flex-col gap-4">
          <AnimatePresence>
            {err && (
              <motion.div
                className="rounded-xl border border-[rgba(244,63,94,.3)] bg-[rgba(244,63,94,.08)] px-4 py-3 text-[12px] text-[#fecdd3]"
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
              >
                {err}
              </motion.div>
            )}
          </AnimatePresence>

          {loading && (
            <div className="flex flex-col gap-4">
              <Skeleton className="h-[420px] w-full !rounded-2xl" />
              <div className="grid grid-cols-4 gap-3">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-24" />)}</div>
            </div>
          )}

          {!res && !loading && (
            <Panel>
              <EmptyState
                icon={<GitCompareArrows size={30} />}
                title="Ready to compare"
                description="Choose a location and two dates, then run the comparison to retrieve real Sentinel-2 observations."
              />
            </Panel>
          )}

          {res && !loading && (
            <motion.div
              className="flex flex-col gap-4"
              initial={reduced ? false : { opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={transition(0.42)}
            >
              <Panel className="p-4">
                <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
                  <div>
                    <div className="font-semibold text-[14px]">Before / After · real Sentinel-2 imagery</div>
                    <div className="mono text-[10px] text-[var(--muted)] mt-1">{res.before.observation.item_id} → {res.after.observation.item_id}</div>
                  </div>
                  <div className="flex items-center gap-2 text-[11px]">
                    <Badge level="info">{res.before.observation.capture_date}</Badge>
                    <span className="text-[var(--faint)]">→</span>
                    <Badge level="info">{res.after.observation.capture_date}</Badge>
                  </div>
                </div>
                <ComparisonSlider
                  before={res.before.observation.thumbnail || res.before.observation.tile_url}
                  after={res.after.observation.thumbnail || res.after.observation.tile_url}
                  beforeLabel={res.before.observation.capture_date}
                  afterLabel={res.after.observation.capture_date}
                />
                <div className="flex flex-wrap gap-x-5 gap-y-1.5 text-[10px] text-[var(--faint)] mt-3 mono">
                  <span>SOURCE · {res.before.observation.source}</span>
                  <span>CLOUD · {res.before.observation.cloud_cover}% / {res.after.observation.cloud_cover}%</span>
                  <span>RESOLUTION · 10 m</span>
                </div>
              </Panel>

              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                <StatCard label="Previous est. area" value={`${res.before.analysis.area_ha}`} suffix="ha" index={0} />
                <StatCard label="Current est. area" value={`${res.after.analysis.area_ha}`} suffix="ha" index={1} />
                <StatCard
                  label="Change"
                  value={`${changePct > 0 ? '+' : ''}${changePct}`}
                  suffix="%"
                  accent={changePct > 10 ? '#fb923c' : changePct < -10 ? '#38bdf8' : '#34d399'}
                  index={2}
                />
                <StatCard label="Confidence" value={(res.change.confidence * 100).toFixed(0)} suffix="%" index={3} />
              </div>

              <Panel className="p-5">
                <div className="font-semibold text-[14px] mb-3 flex items-center gap-2">
                  <AlertTriangle size={16} className="text-[var(--warn)]" /> Change summary
                </div>
                <p className="text-[13px] leading-[1.85] text-[#d5e5df] m-0">{res.change.summary}</p>
                <div className="grid md:grid-cols-2 gap-3 mt-5">
                  <SignalBlock title="Before signals" signals={res.before.analysis.signals ?? {}} />
                  <SignalBlock title="After signals" signals={res.after.analysis.signals ?? {}} />
                </div>
                <p className="text-[10px] text-[var(--faint)] mt-4 mb-0 leading-relaxed">{res.model_note}</p>
              </Panel>
            </motion.div>
          )}
        </div>
      </div>

      <ScanOverlay
        open={scanOpen}
        running={loading}
        error={scanError}
        onClose={() => setScanOpen(false)}
        context="Retrieving two real Sentinel-2 scenes and analysing spectral change"
      />
    </div>
  )
}

function SignalBlock({ title, signals }: { title: string; signals: Record<string, any> }) {
  return (
    <div className="panel-soft p-4">
      <div className="kicker mb-3">{title}</div>
      <div className="mono text-[10.5px] leading-[2] text-[#b7ccc4]">
        {Object.entries(signals)
          .slice(0, 7)
          .map(([k, v]) => <div key={k} className="flex justify-between gap-3"><span className="text-[var(--muted)]">{k}</span><span>{String(v)}</span></div>)}
      </div>
    </div>
  )
}
