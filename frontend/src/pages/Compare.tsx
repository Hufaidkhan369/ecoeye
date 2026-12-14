import { useState } from 'react'
import { api } from '../api'
import { GitCompareArrows, AlertTriangle } from 'lucide-react'

function CompareSlider({ before, after, beforeLabel, afterLabel }: {before:string; after:string; beforeLabel:string; afterLabel:string}) {
  const [pos, setPos] = useState(50)
  return (
    <div className="compare-wrap" onMouseMove={(e)=>{ if(e.buttons!==1) return; const r=e.currentTarget.getBoundingClientRect(); setPos(Math.min(100, Math.max(0, ((e.clientX-r.left)/r.width)*100))) }}
      onTouchMove={(e)=>{ const t=e.touches[0]; const r=e.currentTarget.getBoundingClientRect(); setPos(Math.min(100, Math.max(0, ((t.clientX-r.left)/r.width)*100))) }}>
      <img src={after} alt="After" />
      <div className="compare-overlay" style={{width:`${pos}%`}}>
        <img src={before} alt="Before" style={{width: `calc(100vw * 0.55)` , maxWidth:'1200px'}} />
      </div>
      <div className="compare-handle" style={{left:`${pos}%`}}><GitCompareArrows size={16}/></div>
      <div className="compare-label" style={{left:14}}>{beforeLabel}</div>
      <div className="compare-label" style={{right:14}}>{afterLabel}</div>
      <input type="range" min={0} max={100} value={pos} onChange={e=>setPos(Number(e.target.value))}
        style={{position:'absolute', inset:0, width:'100%', height:'100%', opacity:0, cursor:'ew-resize'}} aria-label="Comparison slider" />
    </div>
  )
}

const PRESETS = [
  {name:'Ghazipur Landfill, Delhi', lat:28.6245, lon:77.3278, country:'India', region:'Delhi'},
  {name:'Bhalswa Landfill, Delhi', lat:28.7394, lon:77.1577, country:'India', region:'Delhi'},
  {name:'Deonar Dumping Ground, Mumbai', lat:19.0711, lon:72.9253, country:'India', region:'Mumbai'},
  {name:'Olusosun Dumpsite, Lagos', lat:6.5938, lon:3.3815, country:'Nigeria', region:'Lagos'},
]

export default function Compare() {
  const today = new Date().toISOString().slice(0,10)
  const lastYear = new Date(Date.now()-365*24*3600*1000).toISOString().slice(0,10)
  const [lat, setLat] = useState('28.6245')
  const [lon, setLon] = useState('77.3278')
  const [name, setName] = useState('Ghazipur Landfill, Delhi')
  const [before, setBefore] = useState(lastYear)
  const [after, setAfter] = useState(today)
  const [loading, setLoading] = useState(false)
  const [err, setErr] = useState('')
  const [res, setRes] = useState<any>(null)

  const run = async (e:any) => {
    e.preventDefault(); setLoading(true); setErr(''); setRes(null)
    try {
      const r = await api.compare({ lat: parseFloat(lat), lon: parseFloat(lon), before, after, name, known: true })
      setRes(r)
    } catch(e:any){ setErr(e.message) } finally { setLoading(false) }
  }

  return (
    <div>
      <div style={{marginBottom:20}}>
        <div className="kicker" style={{marginBottom:6}}>Change detection</div>
        <h1 style={{fontSize:28, margin:0, letterSpacing:'-0.02em'}}>Satellite Change Detection Lab</h1>
        <p style={{color:'var(--muted)', margin:'8px 0 0', fontSize:14, maxWidth:820}}>Compare two real Sentinel-2 observations of the same location. EcoEye fetches actual imagery from Copernicus/ESA (Earth Search) and runs spectral screening on both dates to estimate surface change.</p>
      </div>

      <div style={{display:'grid', gridTemplateColumns:'360px minmax(0,1fr)', gap:16, alignItems:'start'}}>
        <div className="panel" style={{padding:20}}>
          <div style={{fontWeight:650, marginBottom:14}}>Comparison setup</div>
          <form onSubmit={run} style={{display:'flex', flexDirection:'column', gap:12}}>
            <label className="field">Preset location
              <select className="input" value={name} onChange={e=>{ const p=PRESETS.find(x=>x.name===e.target.value); if(p){ setName(p.name); setLat(String(p.lat)); setLon(String(p.lon)); } }}>
                {PRESETS.map(p=><option key={p.name} value={p.name}>{p.name}</option>)}
                <option value={name}>Custom</option>
              </select>
            </label>
            <label className="field">Location name<input className="input" value={name} onChange={e=>setName(e.target.value)} /></label>
            <div style={{display:'grid', gridTemplateColumns:'1fr 1fr', gap:10}}>
              <label className="field">Latitude<input className="input" value={lat} onChange={e=>setLat(e.target.value)} /></label>
              <label className="field">Longitude<input className="input" value={lon} onChange={e=>setLon(e.target.value)} /></label>
            </div>
            <label className="field">Before date (earlier)<input className="input" type="date" value={before} onChange={e=>setBefore(e.target.value)} /></label>
            <label className="field">After date (later)<input className="input" type="date" value={after} onChange={e=>setAfter(e.target.value)} /></label>
            <button className="btn btn-primary" type="submit" disabled={loading} style={{justifyContent:'center'}}>{loading? 'Fetching real satellite imagery...' : 'Run comparison'}</button>
          </form>
          <p style={{fontSize:11, color:'#6f8a81', marginTop:14, lineHeight:1.7}}>Uses nearest available Sentinel-2 L2A scene within ±45 days of each date. Cloud-masked selection. Real imagery; heuristic change estimate.</p>
        </div>

        <div style={{display:'flex', flexDirection:'column', gap:16}}>
          {err && <div className="panel" style={{padding:14, color:'#fda4af', borderColor:'rgba(244,63,94,0.3)'}}>{err}</div>}
          {!res && !loading && <div className="panel" style={{padding:40, textAlign:'center', color:'var(--muted)'}}>
            <GitCompareArrows size={34} style={{margin:'0 auto 12px', display:'block', color:'var(--accent)'}} />
            <div style={{fontWeight:600, color:'#d7e7e1', marginBottom:6}}>Ready to compare</div>
            <div style={{fontSize:14}}>Pick a location and two dates, then run comparison to fetch real Sentinel-2 observations.</div>
          </div>}
          {loading && <div className="panel" style={{padding:40, textAlign:'center', color:'var(--muted)'}}>Fetching real Sentinel-2 imagery from Earth Search STAC and analyzing pixels…</div>}

          {res && (<>
            <div className="panel" style={{padding:18}}>
              <div style={{display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:12, gap:10, flexWrap:'wrap'}}>
                <div><div style={{fontWeight:650}}>Before / After — real Sentinel-2 imagery</div>
                <div style={{fontSize:12, color:'var(--muted)', marginTop:4}}>{res.before.observation.item_id} → {res.after.observation.item_id}</div></div>
                <div style={{display:'flex', gap:8}}>
                  <span className="badge badge-info">{res.before.observation.capture_date}</span>
                  <span style={{color:'var(--muted)'}}>→</span>
                  <span className="badge badge-info">{res.after.observation.capture_date}</span>
                </div>
              </div>
              <CompareSlider
                before={res.before.observation.thumbnail || res.before.observation.tile_url}
                after={res.after.observation.thumbnail || res.after.observation.tile_url}
                beforeLabel={`BEFORE ${res.before.observation.capture_date}`}
                afterLabel={`AFTER ${res.after.observation.capture_date}`} />
              <div style={{display:'flex', gap:16, marginTop:10, fontSize:11, color:'#6f8a81'}}>
                <span>Source: {res.before.observation.source}</span>
                <span>Cloud: {res.before.observation.cloud_cover}% / {res.after.observation.cloud_cover}%</span>
                <span>Resolution: 10m</span>
              </div>
            </div>

            <div style={{display:'grid', gridTemplateColumns:'repeat(4,1fr)', gap:14}}>
              {[
                {label:'Previous est. area', value:`${res.before.analysis.area_ha} ha`},
                {label:'Current est. area', value:`${res.after.analysis.area_ha} ha`},
                {label:'Change', value:`${res.change.change_pct > 0 ? '+' : ''}${res.change.change_pct}%`, color: res.change.change_pct>10?'#fb923c': res.change.change_pct < -10?'#60a5fa':'#34d399'},
                {label:'Confidence', value:`${(res.change.confidence*100).toFixed(0)}%`},
              ].map(s=>(
                <div key={s.label} className="panel stat-card">
                  <div style={{fontSize:12, color:'var(--muted)'}}>{s.label}</div>
                  <div className="stat-value" style={{color:(s as any).color || '#eef8f4'}}>{s.value}</div>
                </div>
              ))}
            </div>

            <div className="panel" style={{padding:20}}>
              <div style={{fontWeight:650, marginBottom:10, display:'flex', alignItems:'center', gap:8}}><AlertTriangle size={16} color="#fbbf24"/> Change summary</div>
              <p style={{margin:0, lineHeight:1.8, color:'#d7e7e1'}}>{res.change.summary}</p>
              <div style={{marginTop:16, display:'grid', gridTemplateColumns:'1fr 1fr', gap:14}}>
                <div className="panel-soft" style={{padding:14}}>
                  <div className="kicker" style={{marginBottom:8}}>Before signals</div>
                  <div style={{fontSize:12, color:'#b7ccc4', lineHeight:1.9, fontFamily:'var(--mono)'}}>
                    {Object.entries(res.before.analysis.signals||{}).slice(0,7).map(([k,v])=><div key={k}>{k}: {String(v)}</div>)}
                  </div>
                </div>
                <div className="panel-soft" style={{padding:14}}>
                  <div className="kicker" style={{marginBottom:8}}>After signals</div>
                  <div style={{fontSize:12, color:'#b7ccc4', lineHeight:1.9, fontFamily:'var(--mono)'}}>
                    {Object.entries(res.after.analysis.signals||{}).slice(0,7).map(([k,v])=><div key={k}>{k}: {String(v)}</div>)}
                  </div>
                </div>
              </div>
              <p style={{fontSize:11, color:'#6f8a81', marginTop:14, lineHeight:1.7}}>{res.model_note}</p>
            </div>
          </>)}
        </div>
      </div>
    </div>
  )
}
