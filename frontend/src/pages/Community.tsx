import { useEffect, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { Send, Users, MessageSquare } from 'lucide-react'
import { api, fmtDate } from '../api'
import { Badge, EmptyState, Panel, SectionHeader, Skeleton } from '../components/UI'
import { transition } from '../lib/motion'

const EMPTY = { lat: '', lon: '', description: '', photo_url: '', reporter: '' }

export default function Community() {
  const [reports, setReports] = useState<any[]>([])
  const [form, setForm] = useState({ ...EMPTY })
  const [msg, setMsg] = useState('')
  const [loading, setLoading] = useState(true)
  const reduced = useReducedMotion()

  const load = () => api.reports().then((r) => setReports(r.reports || [])).catch(() => {}).finally(() => setLoading(false))
  useEffect(() => { load() }, [])

  const submit = async (e: any) => {
    e.preventDefault()
    setMsg('')
    try {
      await api.createReport({ ...form, lat: parseFloat(form.lat), lon: parseFloat(form.lon) })
      setMsg('Report submitted. Thank you — it is stored for review.')
      setForm({ ...EMPTY })
      load()
    } catch (err: any) {
      setMsg('Error: ' + err.message)
    }
  }

  return (
    <div>
      <SectionHeader
        kicker="Citizen science"
        title="Community Reporting"
        description="Report suspected dumping. Submissions are stored for review and can be cross-checked against real satellite observations."
      />

      <div className="grid xl:grid-cols-[400px_minmax(0,1fr)] gap-4 items-start">
        <Panel className="p-5">
          <div className="font-semibold text-[14px] mb-4 flex items-center gap-2"><Users size={16} className="text-[var(--accent-2)]" /> Submit a report</div>
          <form onSubmit={submit} className="flex flex-col gap-3.5">
            <div className="grid grid-cols-2 gap-3">
              <label className="field">Latitude<input className="input" required value={form.lat} onChange={(e) => setForm({ ...form, lat: e.target.value })} placeholder="28.62" /></label>
              <label className="field">Longitude<input className="input" required value={form.lon} onChange={(e) => setForm({ ...form, lon: e.target.value })} placeholder="77.32" /></label>
            </div>
            <label className="field">Description<textarea className="input resize-y" rows={4} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="What did you observe? Size, waste type, access road..." /></label>
            <label className="field">Photo URL (optional)<input className="input" value={form.photo_url} onChange={(e) => setForm({ ...form, photo_url: e.target.value })} placeholder="https://..." /></label>
            <label className="field">Your name (optional)<input className="input" value={form.reporter} onChange={(e) => setForm({ ...form, reporter: e.target.value })} placeholder="Anonymous" /></label>
            <motion.button className="btn btn-primary w-full mt-1" type="submit" whileTap={{ scale: 0.985 }}><Send size={14} /> Submit report</motion.button>
          </form>
          <AnimatePresence>
            {msg && <motion.div className="text-[12px] text-[#bfe9d8] mt-3" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>{msg}</motion.div>}
          </AnimatePresence>
        </Panel>

        <Panel className="!p-0 overflow-x-auto">
          {loading ? (
            <div className="p-5 space-y-2">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-14" />)}</div>
          ) : reports.length === 0 ? (
            <EmptyState icon={<MessageSquare size={26} />} title="No community reports yet" description="Be the first to submit an observation." />
          ) : (
            <table className="data-table">
              <thead><tr><th>ID</th><th>Location</th><th>Description</th><th>Reporter</th><th>Status</th><th>Date</th></tr></thead>
              <tbody>
                {reports.map((r, i) => (
                  <motion.tr key={r.id} initial={reduced ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={transition(0.28, i * 0.03)}>
                    <td className="mono text-[11px]">#{r.id}</td>
                    <td className="mono text-[11px]">{Number(r.lat).toFixed(4)}, {Number(r.lon).toFixed(4)}</td>
                    <td className="max-w-[320px]">{r.description || <span className="text-[var(--muted)]">—</span>}</td>
                    <td>{r.reporter || 'Anonymous'}</td>
                    <td><Badge level="info">{r.status}</Badge></td>
                    <td className="text-[var(--muted)] text-[11.5px]">{fmtDate(r.created_at)}</td>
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
