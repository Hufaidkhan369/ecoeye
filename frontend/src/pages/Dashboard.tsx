import { useEffect, useState } from 'react'
import { api, fmtDate, riskBadge } from '../api'
import { AlertTriangle, MapPinned, Satellite, ScanEye, ArrowUpRight, Activity, ShieldCheck } from 'lucide-react'
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, CartesianGrid } from 'recharts'
import { Link } from 'react-router-dom'

const COLORS: Record<string,string> = { Critical:'#f43f5e', High:'#fb923c', Medium:'#fbbf24', Low:'#34d399' }

export default function Dashboard() {
  const [stats, setStats] = useState<any>(null)
  const [alerts, setAlerts] = useState<any[]>([])
  const [err, setErr] = useState('')
  const [loading, setLoading] = useState(true)
  const [scanning, setScanning] = useState(false)
  const [scanMsg, setScanMsg] = useState('')

  const load = async () => {
    setLoading(true); setErr('')
    try { const [s,a] = await Promise.all([api.stats(), api.alerts({})]); setStats(s); setAlerts((a.alerts||[]).slice(0,6)) }
    catch(e:any){ setErr(e.message) } finally { setLoading(false) }
  }
  useEffect(()=>{ load() }, [])

  const scan = async () => {
    setScanning(true); setScanMsg('Fetching real Sentinel-2 scenes & running analysis (this may take ~30-60s)...')
    try { const r = await api.scanKnown(4); setScanMsg(`Scanned ${r.scanned} site(s). ${r.errors?.length? r.errors.length+' failed (network/STAC).':''}`); await load() }
    catch(e:any){ setScanMsg('Scan failed: '+e.message) } finally { setScanning(false) }
  }

  const t = stats?.totals || {}
  const byRisk = Object.entries(stats?.by_risk || {}).map(([name,value])=>({name, value: value as number}))
  const timeline = (stats?.timeline || []).slice(-12)

  return (
    <div>
      <div style={{display:'flex', justifyContent:'space-between', alignItems:'flex-start', marginBottom:22, gap:16, flexWrap:'wrap'}}>
        <div>
          <div className="kicker" style={{marginBottom:6}}>Overview</div>
          <h1 style={{fontSize:28, margin:0, letterSpacing:'-0.02em'}}>Environmental Intelligence Dashboard</h1>
          <p style={{color:'var(--muted)', margin:'8px 0 0', fontSize:14}}>Real Sentinel-2 observations + spectral screening. All metrics below come from this system's database.</p>
        </div>
        <div style={{display:'flex', gap:10}}>
          <button className="btn" onClick={load} disabled={loading}>Refresh</button>
          <button className="btn btn-primary" onClick={scan} disabled={scanning}><ScanEye size={16}/>{scanning? 'Scanning...' : 'Scan known sites (real)'}</button>
        </div>
      </div>

      {scanMsg && <div className="panel" style={{padding:'12px 16px', marginBottom:16, color:'#bfe9d8', fontSize:13, borderColor:'#2a5a4a'}}>{scanMsg}</div>}
      {err && <div className="panel" style={{padding:'12px 16px', marginBottom:16, color:'#fda4af', borderColor:'rgba(244,63,94,0.3)'}}>Error: {err} — make sure the backend is running.</div>}

      <div style={{display:'grid', gridTemplateColumns:'repeat(6, minmax(0,1fr))', gap:14, marginBottom:18}}>
        {[
          {label:'Monitored zones', value:t.monitored_zones??'—', icon:MapPinned, c:'var(--accent)'},
          {label:'Satellite observations', value:t.satellite_observations??'—', icon:Satellite, c:'#5eead4'},
          {label:'Potential detections', value:t.detections??'—', icon:ScanEye, c:'#93c5fd'},
          {label:'High priority', value:t.high_priority??'—', icon:AlertTriangle, c:'#fb923c'},
          {label:'Est. affected area', value:(t.total_estimated_area_ha??0).toLocaleString()+' ha', icon:Activity, c:'#fbbf24'},
          {label:'Needs verification', value:t.requires_verification??'—', icon:ShieldCheck, c:'#c4b5fd'},
        ].map(s=>{ const I=s.icon; return (
          <div key={s.label} className="panel stat-card">
            <div style={{display:'flex', justifyContent:'space-between', alignItems:'flex-start'}}>
              <div style={{fontSize:12, color:'var(--muted)'}}>{s.label}</div>
              <I size={16} color={s.c} />
            </div>
            <div className="stat-value" style={{color:'#eef8f4'}}>{loading?'…':s.value}</div>
          </div>
        )})}
      </div>

      <div style={{display:'grid', gridTemplateColumns:'1.6fr 1fr', gap:16, marginBottom:16}}>
        <div className="panel" style={{padding:20}}>
          <div style={{display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:14}}>
            <div><div style={{fontWeight:650}}>Detection timeline</div><div style={{fontSize:12, color:'var(--muted)', marginTop:4}}>Detections & estimated area by observation date (real records)</div></div>
          </div>
          {timeline.length === 0 ? <div style={{height:260, display:'flex', alignItems:'center', justifyContent:'center', color:'var(--muted)', fontSize:14, border:'1px dashed var(--line)', borderRadius:10}}>No detections yet. Click “Scan known sites (real)” to fetch real Sentinel-2 data and populate the system.</div> :
          <div style={{height:260}}>
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={timeline} margin={{top:10,right:10,left:-10,bottom:0}}>
                <defs><linearGradient id="g1" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#34d399" stopOpacity={0.35}/><stop offset="100%" stopColor="#34d399" stopOpacity={0}/></linearGradient></defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e2c28" vertical={false} />
                <XAxis dataKey="date" tick={{fill:'#7f9a91', fontSize:11}} axisLine={false} tickLine={false} />
                <YAxis tick={{fill:'#7f9a91', fontSize:11}} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{background:'#16201c', border:'1px solid #2a3d36', borderRadius:10, color:'#e6f2ec'}} />
                <Area type="monotone" dataKey="area_ha" stroke="#34d399" fill="url(#g1)" strokeWidth={2} name="Area (ha)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>}
        </div>
        <div className="panel" style={{padding:20}}>
          <div style={{fontWeight:650, marginBottom:4}}>Risk distribution</div>
          <div style={{fontSize:12, color:'var(--muted)', marginBottom:10}}>By detection risk level</div>
          {byRisk.every(b=>b.value===0) ? <div style={{height:240, display:'flex', alignItems:'center', justifyContent:'center', color:'var(--muted)', fontSize:14}}>No data yet.</div> :
          <div style={{height:240, display:'flex', alignItems:'center'}}>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={byRisk} dataKey="value" nameKey="name" innerRadius={60} outerRadius={90} paddingAngle={3} stroke="none">
                  {byRisk.map((e)=> <Cell key={e.name} fill={COLORS[e.name]||'#5eead4'} />)}
                </Pie>
                <Tooltip contentStyle={{background:'#16201c', border:'1px solid #2a3d36', borderRadius:10, color:'#e6f2ec'}} />
              </PieChart>
            </ResponsiveContainer>
            <div style={{minWidth:120}}>
              {byRisk.map(b=> <div key={b.name} style={{display:'flex', alignItems:'center', gap:8, marginBottom:8, fontSize:13}}><span style={{width:9, height:9, borderRadius:3, background:COLORS[b.name]}}/>{b.name}<span style={{marginLeft:'auto', color:'var(--muted)'}}>{b.value}</span></div>)}
            </div>
          </div>}
        </div>
      </div>

      <div style={{display:'grid', gridTemplateColumns:'1fr 1fr', gap:16}}>
        <div className="panel" style={{padding:20}}>
          <div style={{display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:14}}>
            <div><div style={{fontWeight:650}}>Recent detections</div><div style={{fontSize:12, color:'var(--muted)', marginTop:4}}>Latest screening results</div></div>
            <Link to="/map" className="btn btn-ghost btn-sm">View map <ArrowUpRight size={14}/></Link>
          </div>
          <table className="data-table">
            <thead><tr><th>Location</th><th>Risk</th><th>Area</th><th>Confidence</th><th>Date</th></tr></thead>
            <tbody>
              {(stats?.recent_detections||[]).length===0 && <tr><td colSpan={5} style={{color:'var(--muted)', padding:'24px 14px'}}>No detections yet.</td></tr>}
              {(stats?.recent_detections||[]).map((d:any)=>(
                <tr key={d.id}>
                  <td><Link to={`/investigation/${d.id}`} style={{color:'#bfe9d8', textDecoration:'none'}}>{d.label} #{d.id}</Link><div style={{fontSize:11, color:'var(--muted)'}}>{d.lat.toFixed(3)}, {d.lon.toFixed(3)}</div></td>
                  <td><span className={riskBadge(d.risk)}>{d.risk}</span></td>
                  <td>{d.area_ha} ha</td>
                  <td>{(d.confidence*100).toFixed(0)}%</td>
                  <td style={{color:'var(--muted)'}}>{fmtDate(d.last_seen)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="panel" style={{padding:20}}>
          <div style={{display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:14}}>
            <div><div style={{fontWeight:650}}>Recent alerts</div><div style={{fontSize:12, color:'var(--muted)', marginTop:4}}>System-generated from real analyses</div></div>
            <Link to="/alerts" className="btn btn-ghost btn-sm">All alerts <ArrowUpRight size={14}/></Link>
          </div>
          <div style={{display:'flex', flexDirection:'column', gap:10}}>
            {alerts.length===0 && <div style={{color:'var(--muted)', fontSize:14, padding:'20px 0'}}>No alerts yet.</div>}
            {alerts.map((a:any)=>(
              <div key={a.id} style={{padding:'12px 14px', borderRadius:10, background:'#101816', border:'1px solid #1c2a26', display:'flex', gap:12, alignItems:'flex-start'}}>
                <div style={{marginTop:2}}><span className={riskBadge(a.severity)}>{a.severity}</span></div>
                <div style={{flex:1}}>
                  <div style={{fontSize:14, fontWeight:550}}>{a.title}</div>
                  <div style={{fontSize:12, color:'var(--muted)', marginTop:4}}>{a.location} · {fmtDate(a.created_at)}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
      <p style={{fontSize:11, color:'#628076', marginTop:18, lineHeight:1.7}}>
        Model: {stats?.model_version || 'ecoeye-baseline-v1-spectral'}. Detections are heuristic spectral screenings of real Sentinel-2 imagery — not legal/ground-truth confirmations.
      </p>
    </div>
  )
}
