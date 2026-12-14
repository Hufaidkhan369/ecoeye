import { useEffect, useState } from 'react'
import { api, fmtDate, riskBadge } from '../api'
import { Link } from 'react-router-dom'
import { FileDown, Search } from 'lucide-react'

export default function Reports() {
  const [dets, setDets] = useState<any[]>([])
  const [q, setQ] = useState('')
  useEffect(()=>{ api.detections({}).then(d=>setDets(d.detections||[])).catch(()=>{}) }, [])
  const filtered = dets.filter(d => !q || JSON.stringify(d).toLowerCase().includes(q.toLowerCase()))
  const exportCsv = () => {
    const header = ['id','lat','lon','risk','confidence','area_ha','status','first_seen','last_seen','model_version','label']
    const rows = filtered.map(d => header.map(h => JSON.stringify(d[h] ?? '')).join(','))
    const blob = new Blob([[header.join(','), ...rows].join('\n')], {type:'text/csv'})
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'ecoeye-detections.csv'; a.click()
  }
  return (
    <div>
      <div style={{display:'flex', justifyContent:'space-between', alignItems:'flex-start', marginBottom:20, gap:16, flexWrap:'wrap'}}>
        <div>
          <div className="kicker" style={{marginBottom:6}}>Intelligence</div>
          <h1 style={{fontSize:28, margin:0}}>Detection Reports</h1>
          <p style={{color:'var(--muted)', margin:'8px 0 0', fontSize:14}}>All detection records from real satellite analyses. Export for reporting.</p>
        </div>
        <button className="btn" onClick={exportCsv}><FileDown size={16}/> Export CSV</button>
      </div>
      <div className="panel" style={{padding:16}}>
        <div style={{display:'flex', gap:10, marginBottom:14}}>
          <div style={{position:'relative', flex:1, maxWidth:420}}>
            <Search size={16} style={{position:'absolute', left:12, top:12, color:'var(--muted)'}} />
            <input className="input" style={{paddingLeft:36}} placeholder="Filter reports..." value={q} onChange={e=>setQ(e.target.value)} />
          </div>
        </div>
        <table className="data-table">
          <thead><tr><th>ID</th><th>Label</th><th>Coordinates</th><th>Risk</th><th>Confidence</th><th>Area (ha)</th><th>Status</th><th>Last seen</th><th></th></tr></thead>
          <tbody>
            {filtered.length===0 && <tr><td colSpan={9} style={{padding:24, color:'var(--muted)'}}>No reports yet.</td></tr>}
            {filtered.map((d:any)=>(
              <tr key={d.id}>
                <td style={{fontFamily:'var(--mono)', fontSize:12}}>#{d.id}</td>
                <td>{d.label}</td>
                <td style={{fontFamily:'var(--mono)', fontSize:12}}>{d.lat.toFixed(4)}, {d.lon.toFixed(4)}</td>
                <td><span className={riskBadge(d.risk)}>{d.risk}</span></td>
                <td>{(d.confidence*100).toFixed(0)}%</td>
                <td>{d.area_ha}</td>
                <td style={{color:'var(--muted)'}}>{d.status}</td>
                <td style={{color:'var(--muted)'}}>{fmtDate(d.last_seen)}</td>
                <td><Link to={`/investigation/${d.id}`} className="btn btn-ghost btn-sm">Open</Link></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
