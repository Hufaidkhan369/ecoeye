import { useEffect, useMemo, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { Link } from 'react-router-dom'
import { FileDown, Search, FileText } from 'lucide-react'
import { api, fmtDate } from '../api'
import { Badge, EmptyState, Panel, SectionHeader, Skeleton } from '../components/UI'
import { transition } from '../lib/motion'

export default function Reports() {
  const [dets, setDets] = useState<any[]>([])
  const [q, setQ] = useState('')
  const [loading, setLoading] = useState(true)
  const reduced = useReducedMotion()

  useEffect(() => {
    api.detections({}).then((d) => setDets(d.detections || [])).catch(() => {}).finally(() => setLoading(false))
  }, [])

  const filtered = useMemo(
    () => dets.filter((d) => !q || JSON.stringify(d).toLowerCase().includes(q.toLowerCase())),
    [dets, q],
  )

  const exportCsv = () => {
    const header = ['id', 'lat', 'lon', 'risk', 'confidence', 'area_ha', 'status', 'first_seen', 'last_seen', 'model_version', 'label']
    const rows = filtered.map((d) => header.map((h) => JSON.stringify(d[h] ?? '')).join(','))
    const blob = new Blob([[header.join(','), ...rows].join('\n')], { type: 'text/csv' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = 'ecoeye-detections.csv'
    a.click()
  }

  return (
    <div>
      <SectionHeader
        kicker="Intelligence"
        title="Investigation Reports"
        description="Every detection record from real satellite analyses. Filter, inspect provenance, and export for reporting."
        action={<button className="btn btn-sm" onClick={exportCsv}><FileDown size={14} /> Export CSV</button>}
      />

      <Panel className="p-4 sm:p-5">
        <div className="relative max-w-[420px] mb-4">
          <Search size={15} className="absolute left-3 top-3 text-[var(--muted)]" />
          <input className="input !pl-9" placeholder="Filter reports..." value={q} onChange={(e) => setQ(e.target.value)} />
        </div>

        {loading ? (
          <div className="space-y-2">{[0, 1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-12" />)}</div>
        ) : filtered.length === 0 ? (
          <EmptyState icon={<FileText size={26} />} title="No reports found" description={q ? 'Try a different filter.' : 'Run a scan or analysis to create reports.'} />
        ) : (
          <div className="overflow-x-auto">
            <table className="data-table">
              <thead>
                <tr><th>ID</th><th>Label</th><th>Coordinates</th><th>Risk</th><th>Confidence</th><th>Area</th><th>Status</th><th>Last seen</th><th /></tr>
              </thead>
              <tbody>
                <AnimatePresence initial={false}>
                  {filtered.map((d, i) => (
                    <motion.tr
                      key={d.id}
                      initial={reduced ? false : { opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      transition={transition(0.28, Math.min(i, 8) * 0.025)}
                    >
                      <td className="mono text-[11px]">#{d.id}</td>
                      <td>{d.label}</td>
                      <td className="mono text-[11px]">{Number(d.lat).toFixed(4)}, {Number(d.lon).toFixed(4)}</td>
                      <td><Badge level={d.risk} /></td>
                      <td className="mono text-[11px]">{(d.confidence * 100).toFixed(0)}%</td>
                      <td className="mono text-[11px]">{d.area_ha} ha</td>
                      <td className="text-[var(--muted)] text-[11.5px]">{d.status}</td>
                      <td className="text-[var(--muted)] text-[11.5px]">{fmtDate(d.last_seen)}</td>
                      <td><Link to={`/investigation/${d.id}`} className="btn btn-ghost btn-sm">Open</Link></td>
                    </motion.tr>
                  ))}
                </AnimatePresence>
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </div>
  )
}
