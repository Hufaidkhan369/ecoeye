import { useEffect, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { Plus, Trash2, Pause, Play, MapPinned } from 'lucide-react'
import { api } from '../api'
import { Badge, EmptyState, Panel, SectionHeader, Skeleton } from '../components/UI'
import { transition } from '../lib/motion'

const EMPTY = {
  name: '',
  lat: '',
  lon: '',
  radius_km: '2',
  country: '',
  region: '',
  frequency_days: '7',
  alert_threshold_pct: '15',
}

export default function Zones() {
  const [zones, setZones] = useState<any[]>([])
  const [form, setForm] = useState({ ...EMPTY })
  const [msg, setMsg] = useState('')
  const [loading, setLoading] = useState(true)
  const reduced = useReducedMotion()

  const load = async () => {
    try {
      const r = await api.zones()
      setZones(r.zones || [])
    } finally {
      setLoading(false)
    }
  }
  useEffect(() => {
    load()
  }, [])

  const create = async (e: any) => {
    e.preventDefault()
    setMsg('')
    try {
      await api.createZone({
        ...form,
        lat: parseFloat(form.lat),
        lon: parseFloat(form.lon),
        radius_km: parseFloat(form.radius_km),
        frequency_days: parseInt(form.frequency_days),
        alert_threshold_pct: parseFloat(form.alert_threshold_pct),
      })
      setForm({ ...EMPTY })
      setMsg('Monitoring zone created.')
      load()
    } catch (err: any) {
      setMsg('Error: ' + err.message)
    }
  }

  const toggle = async (z: any) => {
    await api.updateZone(z.id, { active: !z.active })
    load()
  }
  const del = async (id: number) => {
    if (!window.confirm('Delete this monitoring zone?')) return
    await api.deleteZone(id)
    load()
  }

  return (
    <div>
      <SectionHeader
        kicker="Monitoring"
        title="Monitoring Zones"
        description="Save locations to watch. EcoEye checks for new Sentinel-2 observations whenever you run an analysis or scan."
      />

      <div className="grid xl:grid-cols-[360px_minmax(0,1fr)] gap-4 items-start">
        <Panel className="p-5">
          <div className="font-semibold text-[14px] mb-4 flex items-center gap-2">
            <motion.span whileHover={{ rotate: 90 }} transition={transition(0.25)}><Plus size={16} className="text-[var(--accent-2)]" /></motion.span>
            Add a zone
          </div>
          <form onSubmit={create} className="flex flex-col gap-3.5">
            <label className="field">Name<input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. My monitoring zone" required /></label>
            <div className="grid grid-cols-2 gap-3">
              <label className="field">Latitude<input className="input" value={form.lat} onChange={(e) => setForm({ ...form, lat: e.target.value })} required /></label>
              <label className="field">Longitude<input className="input" value={form.lon} onChange={(e) => setForm({ ...form, lon: e.target.value })} required /></label>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <label className="field">Radius (km)<input className="input" type="number" step="0.5" value={form.radius_km} onChange={(e) => setForm({ ...form, radius_km: e.target.value })} /></label>
              <label className="field">Alert threshold (%)<input className="input" type="number" value={form.alert_threshold_pct} onChange={(e) => setForm({ ...form, alert_threshold_pct: e.target.value })} /></label>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <label className="field">Country<input className="input" value={form.country} onChange={(e) => setForm({ ...form, country: e.target.value })} /></label>
              <label className="field">Region<input className="input" value={form.region} onChange={(e) => setForm({ ...form, region: e.target.value })} /></label>
            </div>
            <label className="field">Check frequency (days)<input className="input" type="number" value={form.frequency_days} onChange={(e) => setForm({ ...form, frequency_days: e.target.value })} /></label>
            <motion.button className="btn btn-primary w-full mt-1" type="submit" whileTap={{ scale: 0.985 }}>Create zone</motion.button>
          </form>
          <AnimatePresence>
            {msg && (
              <motion.div className="text-[12px] text-[#bfe9d8] mt-3" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                {msg}
              </motion.div>
            )}
          </AnimatePresence>
        </Panel>

        <Panel className="!p-0 overflow-x-auto">
          {loading ? (
            <div className="p-5 space-y-2">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-14" />)}</div>
          ) : zones.length === 0 ? (
            <EmptyState icon={<MapPinned size={26} />} title="No monitoring zones" description="Create one, or scan known sites to auto-create reference zones." />
          ) : (
            <table className="data-table">
              <thead><tr><th>Zone</th><th>Location</th><th>Radius</th><th>Threshold</th><th>Status</th><th /></tr></thead>
              <tbody>
                {zones.map((z, i) => (
                  <motion.tr
                    key={z.id}
                    initial={reduced ? false : { opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={transition(0.3, i * 0.035)}
                  >
                    <td>
                      <div className="font-medium">{z.name}</div>
                      <div className="text-[10.5px] text-[var(--muted)] mt-0.5">{z.region}{z.region && z.country ? ', ' : ''}{z.country}</div>
                    </td>
                    <td className="mono text-[11px]">{Number(z.lat).toFixed(4)}, {Number(z.lon).toFixed(4)}</td>
                    <td className="mono text-[11px]">{z.radius_km} km</td>
                    <td className="mono text-[11px]">{z.alert_threshold_pct}%</td>
                    <td><Badge level={z.active ? 'low' : 'neutral'}>{z.active ? 'Active' : 'Paused'}</Badge></td>
                    <td className="text-right">
                      <button className="btn btn-ghost btn-sm" onClick={() => toggle(z)} title={z.active ? 'Pause' : 'Resume'}>
                        {z.active ? <Pause size={13} /> : <Play size={13} />}
                      </button>
                      <button className="btn btn-ghost btn-sm" onClick={() => del(z.id)} title="Delete"><Trash2 size={13} /></button>
                    </td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
          )}
        </Panel>
      </div>
    </div>
  )
}
