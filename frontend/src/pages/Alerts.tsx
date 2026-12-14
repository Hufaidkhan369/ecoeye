import { useEffect, useState } from 'react'
import { api, fmtDate, severityBadge } from '../api'
import { Bell, CheckCheck, Eye } from 'lucide-react'

export default function Alerts() {
  const [alerts, setAlerts] = useState<any[]>([])
  const [filter, setFilter] = useState('All')
  const [loading, setLoading] = useState(true)
  const load = async () => { setLoading(true); try { const p: any = {}; if(filter!=='All') p.severity=filter; const r = await api.alerts(p); setAlerts(r.alerts||[]) } finally { setLoading(false) } }
  useEffect(()=>{ load() }, [filter])
  const mark = async (id:number, patch:any) => { await api.updateAlert(id, patch); load() }
  const markAll = async () => { await api.markAllRead(); load() }
  return (
    <div>
      <div style={{display:'flex', justifyContent:'space-between', alignItems:'flex-start', marginBottom:20, gap:16, flexWrap:'wrap'}}>
        <div>
          <div className="kicker" style={{marginBottom:6}}>Notifications</div>
          <h1 style={{fontSize:28, margin:0}}>Alerts & Notifications</h1>
          <p style={{color:'var(--muted)', margin:'8px 0 0', fontSize:14}}>Generated from real satellite analyses. Dedupe prevents repeat alerts for the same unchanged observation.</p>
        </div>
        <div style={{display:'flex', gap:10}}>
          <select className="input" style={{width:160}} value={filter} onChange={e=>setFilter(e.target.value)}>
            {['All','Critical','High','Medium','Low'].map(s=><option key={s}>{s}</option>)}
          </select>
          <button className="btn" onClick={markAll}><CheckCheck size={16}/> Mark all read</button>
        </div>
      </div>
      <div className="panel" style={{padding:8}}>
        {loading && <div style={{padding:24, color:'var(--muted)'}}>Loading...</div>}
        {!loading && alerts.length===0 && <div style={{padding:40, textAlign:'center', color:'var(--muted)'}}><Bell size={28} style={{margin:'0 auto 10px', display:'block'}}/>No alerts yet. Run a scan or analysis to generate alerts.</div>}
        {alerts.map((a:any)=>(
          <div key={a.id} style={{padding:'16px 16px', borderBottom:'1px solid #182320', display:'grid', gridTemplateColumns:'120px minmax(0,1fr) 180px', gap:16, alignItems:'start', opacity: a.read?0.72:1}}>
            <div><span className={severityBadge(a.severity)}>{a.severity}</span><div style={{fontSize:11, color:'var(--muted)', marginTop:10}}>{fmtDate(a.created_at)}</div></div>
            <div>
              <div style={{fontWeight:650, marginBottom:6}}>{a.title}</div>
              <div style={{fontSize:13, color:'#b7ccc4', lineHeight:1.7, marginBottom:8}}>{a.reason}</div>
              <div style={{display:'flex', gap:14, fontSize:12, color:'var(--muted)', flexWrap:'wrap'}}>
                <span>Location: <span style={{color:'#d7e7e1'}}>{a.location || `${a.lat?.toFixed(3)}, ${a.lon?.toFixed(3)}`}</span></span>
                <span>Area: <span style={{color:'#d7e7e1'}}>{a.area_ha} ha</span></span>
                {a.change_pct!=null && <span>Change: <span style={{color:'#d7e7e1'}}>{a.change_pct}%</span></span>}
                <span>Confidence: <span style={{color:'#d7e7e1'}}>{(a.confidence*100).toFixed(0)}%</span></span>
              </div>
              <div style={{marginTop:8, fontSize:12, color:'#86c9b3'}}>Recommended: {a.recommended_action}</div>
              {a.evidence?.thumbnail && <img src={a.evidence.thumbnail} alt="evidence" style={{marginTop:10, width:220, height:120, objectFit:'cover', borderRadius:8, border:'1px solid var(--line)'}} />}
            </div>
            <div style={{display:'flex', gap:8, justifyContent:'flex-end', flexWrap:'wrap'}}>
              {!a.read && <button className="btn btn-sm" onClick={()=>mark(a.id,{read:true})}>Mark read</button>}
              {!a.investigated && <button className="btn btn-sm" onClick={()=>mark(a.id,{investigated:true, read:true})}><Eye size={14}/> Investigated</button>}
              {a.investigated && <span className="badge badge-low">Investigated</span>}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
