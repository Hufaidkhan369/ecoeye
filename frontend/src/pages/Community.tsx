import { useEffect, useState } from 'react'
import { api, fmtDate } from '../api'
import { Send } from 'lucide-react'

export default function Community() {
  const [reports, setReports] = useState<any[]>([])
  const [form, setForm] = useState({lat:'', lon:'', description:'', photo_url:'', reporter:''})
  const [msg, setMsg] = useState('')
  const load = () => api.reports().then(r=>setReports(r.reports||[])).catch(()=>{})
  useEffect(()=>{ load() }, [])
  const submit = async (e:any) => {
    e.preventDefault(); setMsg('')
    try { await api.createReport({...form, lat:parseFloat(form.lat), lon:parseFloat(form.lon)}); setMsg('Report submitted. Thank you.'); setForm({lat:'',lon:'',description:'',photo_url:'',reporter:''}); load() }
    catch(err:any){ setMsg('Error: '+err.message) }
  }
  return (
    <div>
      <div style={{marginBottom:20}}>
        <div className="kicker" style={{marginBottom:6}}>Citizen science</div>
        <h1 style={{fontSize:28, margin:0}}>Community Reporting</h1>
        <p style={{color:'var(--muted)', margin:'8px 0 0', fontSize:14}}>Report suspected illegal dumping. Submissions are stored for admin review and can be cross-checked against satellite observations.</p>
      </div>
      <div style={{display:'grid', gridTemplateColumns:'420px minmax(0,1fr)', gap:16, alignItems:'start'}}>
        <div className="panel" style={{padding:20}}>
          <div style={{fontWeight:650, marginBottom:14}}>Submit a report</div>
          <form onSubmit={submit} style={{display:'flex', flexDirection:'column', gap:12}}>
            <div style={{display:'grid', gridTemplateColumns:'1fr 1fr', gap:10}}>
              <label className="field">Latitude<input className="input" required value={form.lat} onChange={e=>setForm({...form,lat:e.target.value})} placeholder="28.62"/></label>
              <label className="field">Longitude<input className="input" required value={form.lon} onChange={e=>setForm({...form,lon:e.target.value})} placeholder="77.32"/></label>
            </div>
            <label className="field">Description<textarea className="input" rows={4} value={form.description} onChange={e=>setForm({...form,description:e.target.value})} placeholder="What did you observe? Size, type of waste, access road..." /></label>
            <label className="field">Photo URL (optional)<input className="input" value={form.photo_url} onChange={e=>setForm({...form,photo_url:e.target.value})} placeholder="https://..."/></label>
            <label className="field">Your name (optional)<input className="input" value={form.reporter} onChange={e=>setForm({...form,reporter:e.target.value})} placeholder="Anonymous"/></label>
            <button className="btn btn-primary" type="submit" style={{justifyContent:'center'}}><Send size={15}/> Submit report</button>
          </form>
          {msg && <div style={{marginTop:12, fontSize:13, color:'#bfe9d8'}}>{msg}</div>}
        </div>
        <div className="panel" style={{padding:8}}>
          <table className="data-table">
            <thead><tr><th>ID</th><th>Location</th><th>Description</th><th>Reporter</th><th>Status</th><th>Date</th></tr></thead>
            <tbody>
              {reports.length===0 && <tr><td colSpan={6} style={{padding:24, color:'var(--muted)'}}>No community reports yet.</td></tr>}
              {reports.map((r:any)=>(
                <tr key={r.id}>
                  <td style={{fontFamily:'var(--mono)', fontSize:12}}>#{r.id}</td>
                  <td style={{fontFamily:'var(--mono)', fontSize:12}}>{r.lat.toFixed(4)}, {r.lon.toFixed(4)}</td>
                  <td style={{maxWidth:320}}>{r.description || <span style={{color:'var(--muted)'}}>—</span>}</td>
                  <td>{r.reporter}</td>
                  <td><span className="badge badge-info">{r.status}</span></td>
                  <td style={{color:'var(--muted)'}}>{fmtDate(r.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
