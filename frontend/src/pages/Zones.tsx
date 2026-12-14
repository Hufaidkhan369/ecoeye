import { useEffect, useState } from 'react'
import { api } from '../api'
import { Plus, Trash2, Pause, Play } from 'lucide-react'

export default function Zones() {
  const [zones, setZones] = useState<any[]>([])
  const [form, setForm] = useState({name:'', lat:'', lon:'', radius_km:'2', country:'', region:'', frequency_days:'7', alert_threshold_pct:'15'})
  const [msg, setMsg] = useState('')
  const load = async () => { const r = await api.zones(); setZones(r.zones||[]) }
  useEffect(()=>{ load() }, [])
  const create = async (e:any) => {
    e.preventDefault(); setMsg('')
    try {
      await api.createZone({...form, lat:parseFloat(form.lat), lon:parseFloat(form.lon), radius_km:parseFloat(form.radius_km), frequency_days:parseInt(form.frequency_days), alert_threshold_pct:parseFloat(form.alert_threshold_pct)})
      setForm({name:'', lat:'', lon:'', radius_km:'2', country:'', region:'', frequency_days:'7', alert_threshold_pct:'15'})
      setMsg('Monitoring zone created.'); load()
    } catch(err:any){ setMsg('Error: '+err.message) }
  }
  const toggle = async (z:any) => { await api.updateZone(z.id, {active: !z.active}); load() }
  const del = async (id:number) => { if(!confirm('Delete this zone?')) return; await api.deleteZone(id); load() }

  return (
    <div>
      <div style={{marginBottom:20}}>
        <div className="kicker" style={{marginBottom:6}}>Monitoring</div>
        <h1 style={{fontSize:28, margin:0}}>My Monitoring Zones</h1>
        <p style={{color:'var(--muted)', margin:'8px 0 0', fontSize:14}}>Save locations to monitor. The system checks for new Sentinel-2 observations when you run analysis/scan (scheduled auto-scan can be added via worker/cron).</p>
      </div>
      <div style={{display:'grid', gridTemplateColumns:'380px minmax(0,1fr)', gap:16, alignItems:'start'}}>
        <div className="panel" style={{padding:20}}>
          <div style={{fontWeight:650, marginBottom:14, display:'flex', alignItems:'center', gap:8}}><Plus size={16} color="var(--accent)"/> Add monitoring zone</div>
          <form onSubmit={create} style={{display:'flex', flexDirection:'column', gap:12}}>
            <label className="field">Name<input className="input" value={form.name} onChange={e=>setForm({...form,name:e.target.value})} placeholder="e.g. Ghazipur watch" required/></label>
            <div style={{display:'grid', gridTemplateColumns:'1fr 1fr', gap:10}}>
              <label className="field">Latitude<input className="input" value={form.lat} onChange={e=>setForm({...form,lat:e.target.value})} required/></label>
              <label className="field">Longitude<input className="input" value={form.lon} onChange={e=>setForm({...form,lon:e.target.value})} required/></label>
            </div>
            <div style={{display:'grid', gridTemplateColumns:'1fr 1fr', gap:10}}>
              <label className="field">Radius (km)<input className="input" type="number" step="0.5" value={form.radius_km} onChange={e=>setForm({...form,radius_km:e.target.value})}/></label>
              <label className="field">Alert threshold (%)<input className="input" type="number" value={form.alert_threshold_pct} onChange={e=>setForm({...form,alert_threshold_pct:e.target.value})}/></label>
            </div>
            <div style={{display:'grid', gridTemplateColumns:'1fr 1fr', gap:10}}>
              <label className="field">Country<input className="input" value={form.country} onChange={e=>setForm({...form,country:e.target.value})}/></label>
              <label className="field">Region<input className="input" value={form.region} onChange={e=>setForm({...form,region:e.target.value})}/></label>
            </div>
            <label className="field">Check frequency (days)<input className="input" type="number" value={form.frequency_days} onChange={e=>setForm({...form,frequency_days:e.target.value})}/></label>
            <button className="btn btn-primary" type="submit" style={{justifyContent:'center'}}>Create zone</button>
          </form>
          {msg && <div style={{marginTop:12, fontSize:13, color:'#bfe9d8'}}>{msg}</div>}
        </div>
        <div className="panel" style={{padding:8}}>
          <table className="data-table">
            <thead><tr><th>Zone</th><th>Location</th><th>Radius</th><th>Threshold</th><th>Status</th><th></th></tr></thead>
            <tbody>
              {zones.length===0 && <tr><td colSpan={6} style={{padding:24, color:'var(--muted)'}}>No zones yet. Add one or run a scan (scans auto-create zones for known sites).</td></tr>}
              {zones.map((z:any)=>(
                <tr key={z.id}>
                  <td><div style={{fontWeight:600}}>{z.name}</div><div style={{fontSize:11, color:'var(--muted)'}}>{z.region}{z.region&&z.country?', ':''}{z.country}</div></td>
                  <td style={{fontFamily:'var(--mono)', fontSize:12}}>{z.lat.toFixed(4)}, {z.lon.toFixed(4)}</td>
                  <td>{z.radius_km} km</td>
                  <td>{z.alert_threshold_pct}%</td>
                  <td>{z.active ? <span className="badge badge-low">Active</span> : <span className="badge" style={{background:'rgba(255,255,255,0.05)', color:'#9aa'}}>Paused</span>}</td>
                  <td style={{textAlign:'right'}}>
                    <button className="btn btn-ghost btn-sm" onClick={()=>toggle(z)} title={z.active?'Pause':'Resume'}>{z.active?<Pause size={14}/>:<Play size={14}/>}</button>
                    <button className="btn btn-ghost btn-sm" onClick={()=>del(z.id)} title="Delete"><Trash2 size={14}/></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
