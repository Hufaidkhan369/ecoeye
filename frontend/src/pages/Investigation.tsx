import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { api, fmtDate, riskBadge } from '../api'
import { ArrowLeft, ExternalLink } from 'lucide-react'

export default function Investigation() {
  const { id } = useParams()
  const [data, setData] = useState<any>(null)
  const [err, setErr] = useState('')
  useEffect(()=>{ api.detection(Number(id)).then(setData).catch(e=>setErr(e.message)) }, [id])
  if (err) return <div className="panel" style={{padding:20, color:'#fda4af'}}>{err}</div>
  if (!data) return <div style={{color:'var(--muted)'}}>Loading investigation...</div>
  const d = data.detection
  const obs = data.observation
  return (
    <div>
      <Link to="/dashboard" className="btn btn-ghost btn-sm" style={{marginBottom:14}}><ArrowLeft size={14}/> Back</Link>
      <div style={{display:'flex', justifyContent:'space-between', alignItems:'flex-start', gap:16, flexWrap:'wrap', marginBottom:20}}>
        <div>
          <div className="kicker" style={{marginBottom:6}}>Investigation report</div>
          <h1 style={{fontSize:28, margin:0}}>{d.label} <span style={{color:'var(--muted)'}}>#{d.id}</span></h1>
          <div style={{display:'flex', gap:10, marginTop:10, alignItems:'center', flexWrap:'wrap'}}>
            <span className={riskBadge(d.risk)}>{d.risk} risk</span>
            <span className="badge badge-info">{(d.confidence*100).toFixed(0)}% confidence</span>
            <span className="badge" style={{background:'rgba(255,255,255,0.06)', color:'#cbd5d1'}}>{d.status}</span>
          </div>
        </div>
        <div style={{display:'flex', gap:10}}>
          <a className="btn btn-sm" href={`https://www.openstreetmap.org/?mlat=${d.lat}&mlon=${d.lon}#map=14/${d.lat}/${d.lon}`} target="_blank" rel="noreferrer"><ExternalLink size={14}/> OpenStreetMap</a>
          <a className="btn btn-sm" href={`https://www.google.com/maps/search/?api=1&query=${d.lat},${d.lon}`} target="_blank" rel="noreferrer"><ExternalLink size={14}/> Google Maps</a>
        </div>
      </div>

      <div style={{display:'grid', gridTemplateColumns:'1.2fr 1fr', gap:16}}>
        <div style={{display:'flex', flexDirection:'column', gap:16}}>
          <div className="panel" style={{padding:20}}>
            <div style={{fontWeight:650, marginBottom:14}}>Satellite evidence (real)</div>
            {obs?.thumbnail ? <img src={obs.thumbnail} alt="Sentinel-2" style={{width:'100%', borderRadius:12, border:'1px solid var(--line)', maxHeight:420, objectFit:'cover'}} /> : <div style={{color:'var(--muted)'}}>No image preview available.</div>}
            <div style={{display:'grid', gridTemplateColumns:'repeat(4,1fr)', gap:10, marginTop:14}}>
              {[['Source','Sentinel-2 L2A'],['Capture date', obs?.capture_date],['Cloud cover', obs?.cloud_cover!=null? obs.cloud_cover+'%':'—'],['Resolution','10 m']].map(([k,v])=>(
                <div key={k as string} className="panel-soft" style={{padding:12}}><div style={{fontSize:11, color:'var(--muted)'}}>{k}</div><div style={{fontSize:13, marginTop:4, fontWeight:600}}>{v as any}</div></div>
              ))}
            </div>
            {obs?.item_id && <div style={{marginTop:10, fontSize:11, color:'#6f8a81', fontFamily:'var(--mono)'}}>Scene ID: {obs.item_id}</div>}
          </div>

          <div className="panel" style={{padding:20}}>
            <div style={{fontWeight:650, marginBottom:12}}>Why this was flagged</div>
            <p style={{margin:0, lineHeight:1.8, color:'#d7e7e1'}}>{d.explanation}</p>
            <div style={{marginTop:14}} className="panel-soft">
              <div style={{padding:14}}>
                <div className="kicker" style={{marginBottom:8}}>Signals (from real image analysis)</div>
                <div style={{display:'grid', gridTemplateColumns:'repeat(3,1fr)', gap:8}}>
                  {Object.entries(d.signals||{}).map(([k,v])=>(
                    <div key={k} style={{fontSize:12, padding:'8px 0', borderBottom:'1px solid #1c2a26'}}>
                      <div style={{color:'var(--muted)', fontSize:11}}>{k}</div>
                      <div style={{fontFamily:'var(--mono)', marginTop:4}}>{String(v)}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
            <p style={{fontSize:11, color:'#6f8a81', marginTop:14, lineHeight:1.7}}>{data.model_note}</p>
          </div>
        </div>

        <div style={{display:'flex', flexDirection:'column', gap:16}}>
          <div className="panel" style={{padding:20}}>
            <div style={{fontWeight:650, marginBottom:14}}>Detection summary</div>
            {[
              ['Location', `${d.lat.toFixed(5)}, ${d.lon.toFixed(5)}`],
              ['Estimated area', `${d.area_ha} ha (heuristic estimate)`],
              ['Confidence', `${(d.confidence*100).toFixed(1)}%`],
              ['Risk level', d.risk],
              ['Status', d.status],
              ['First seen', fmtDate(d.first_seen)],
              ['Last seen', fmtDate(d.last_seen)],
              ['Model', d.model_version],
            ].map(([k,v])=>(
              <div key={k as string} style={{display:'flex', justifyContent:'space-between', gap:16, padding:'10px 0', borderBottom:'1px solid #182320', fontSize:13}}>
                <span style={{color:'var(--muted)'}}>{k}</span><span style={{textAlign:'right'}}>{v as any}</span>
              </div>
            ))}
          </div>

          <div className="panel" style={{padding:20}}>
            <div style={{fontWeight:650, marginBottom:12}}>Recommended actions</div>
            <ul style={{margin:0, paddingLeft:18, color:'#d7e7e1', lineHeight:1.9, fontSize:14}}>
              <li>Field verification by municipal/environment team.</li>
              <li>Compare with historical imagery in Change Lab.</li>
              <li>Check proximity to water bodies/settlements (OSM links above).</li>
              <li>If confirmed, document with geo-tagged photos via Community report.</li>
            </ul>
          </div>

          <div className="panel" style={{padding:20}}>
            <div style={{fontWeight:650, marginBottom:12}}>History for this zone</div>
            {(data.history||[]).length===0 ? <div style={{color:'var(--muted)', fontSize:13}}>No prior detections in this zone.</div> :
            <div style={{display:'flex', flexDirection:'column', gap:8}}>
              {data.history.map((h:any)=>(
                <Link key={h.id} to={`/investigation/${h.id}`} style={{padding:'10px 12px', background:'#101816', border:'1px solid #1c2a26', borderRadius:10, textDecoration:'none', color:'inherit', display:'flex', justifyContent:'space-between', fontSize:13}}>
                  <span>#{h.id} · {fmtDate(h.last_seen)}</span>
                  <span style={{color:'var(--muted)'}}>{h.area_ha} ha · {(h.confidence*100).toFixed(0)}%</span>
                </Link>
              ))}
            </div>}
          </div>
        </div>
      </div>
    </div>
  )
}
