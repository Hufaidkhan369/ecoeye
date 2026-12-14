import { useEffect, useMemo, useState } from 'react'
import { MapContainer, TileLayer, CircleMarker, Popup, useMap } from 'react-leaflet'
import { api, riskBadge, fmtDate } from '../api'
import { Link } from 'react-router-dom'
import { Search, LocateFixed } from 'lucide-react'

const riskColor: Record<string,string> = { Critical:'#f43f5e', High:'#fb923c', Medium:'#fbbf24', Low:'#34d399' }

function FlyTo({ center }: { center: [number,number] | null }) {
  const map = useMap()
  useEffect(()=>{ if(center) map.flyTo(center, 11, {duration:1.2}) }, [center, map])
  return null
}

export default function MapPage() {
  const [detections, setDetections] = useState<any[]>([])
  const [sites, setSites] = useState<any[]>([])
  const [, setLoading] = useState(true)
  const [q, setQ] = useState('')
  const [searching, setSearching] = useState(false)
  const [center, setCenter] = useState<[number,number] | null>(null)
  const [risk, setRisk] = useState('All')
  const [showKnown, setShowKnown] = useState(true)
  const [selected, setSelected] = useState<any>(null)
  const [err, setErr] = useState('')
  const [analyzing, setAnalyzing] = useState(false)
  const [msg, setMsg] = useState('')

  const load = async () => {
    setLoading(true)
    try { const [d, k] = await Promise.all([api.detections({}), api.knownSites()]); setDetections(d.detections||[]); setSites(k.sites||[]) }
    catch(e:any){ setErr(e.message) } finally { setLoading(false) }
  }
  useEffect(()=>{ load() }, [])

  const filtered = useMemo(()=> detections.filter(d => risk==='All' || d.risk===risk), [detections, risk])

  const doSearch = async (e:any) => {
    e.preventDefault(); if(!q.trim()) return;
    setSearching(true); setMsg('')
    try {
      const r = await api.geocode(q)
      if (r.results?.[0]) { const g=r.results[0]; setCenter([g.lat, g.lon]); setMsg(`Found: ${g.name}`) }
      else setMsg('No results found.')
    } catch(err:any){ setMsg('Search failed: '+err.message) } finally { setSearching(false) }
  }

  const analyzeHere = async () => {
    if (!center) { setMsg('Search or pick a location first.'); return }
    setAnalyzing(true); setMsg('Fetching real Sentinel-2 scene and running spectral analysis...')
    try {
      const r = await api.analyze({ lat:center[0], lon:center[1], name: q || `Location ${center[0].toFixed(4)},${center[1].toFixed(4)}` })
      setMsg(`Analysis complete: ${r.detection.risk} risk, confidence ${(r.detection.confidence*100).toFixed(0)}%, area ~${r.detection.area_ha} ha. Observation: ${r.observation.item_id} (${r.observation.capture_date}).`)
      await load()
      setSelected({ ...r.detection, observation: r.observation, zone: r.zone })
    } catch(e:any){ setMsg('Analysis failed: '+e.message) } finally { setAnalyzing(false) }
  }

  return (
    <div>
      <div style={{display:'flex', justifyContent:'space-between', alignItems:'flex-start', marginBottom:18, gap:16, flexWrap:'wrap'}}>
        <div>
          <div className="kicker" style={{marginBottom:6}}>Global monitoring</div>
          <h1 style={{fontSize:28, margin:0, letterSpacing:'-0.02em'}}>Interactive Satellite Map</h1>
          <p style={{color:'var(--muted)', margin:'8px 0 0', fontSize:14}}>Real Sentinel-2 observations. Markers show screened potential dumping sites (not confirmed landfills).</p>
        </div>
        <div style={{display:'flex', gap:8, alignItems:'center'}}>
          <label style={{display:'flex', alignItems:'center', gap:8, fontSize:13, color:'var(--muted)'}}><input type="checkbox" checked={showKnown} onChange={e=>setShowKnown(e.target.checked)} /> Show known sites</label>
          <select className="input" style={{width:160}} value={risk} onChange={e=>setRisk(e.target.value)}>
            {['All','Critical','High','Medium','Low'].map(r=><option key={r} value={r}>{r==='All'?'All risk levels':r}</option>)}
          </select>
        </div>
      </div>

      <div style={{display:'grid', gridTemplateColumns:'minmax(0,1fr) 360px', gap:16}}>
        <div>
          <form onSubmit={doSearch} style={{display:'flex', gap:10, marginBottom:12}}>
            <div style={{position:'relative', flex:1}}>
              <Search size={16} style={{position:'absolute', left:12, top:12, color:'var(--muted)'}} />
              <input className="input" style={{paddingLeft:36}} placeholder="Search a place (e.g. Ghazipur Delhi, Lagos, Manila)..." value={q} onChange={e=>setQ(e.target.value)} />
            </div>
            <button className="btn" type="submit" disabled={searching}>{searching?'Searching...':'Search'}</button>
            <button className="btn btn-primary" type="button" onClick={analyzeHere} disabled={analyzing || !center}><LocateFixed size={16}/>{analyzing?'Analyzing...':'Analyze location'}</button>
          </form>
          {msg && <div style={{marginBottom:10, fontSize:13, color:'#bfe9d8', background:'#101816', border:'1px solid #20332d', padding:'10px 12px', borderRadius:10}}>{msg}</div>}
          {err && <div style={{marginBottom:10, fontSize:13, color:'#fda4af'}}>Error: {err}</div>}

          <div className="map-wrap" style={{height:640}}>
            <MapContainer center={[22.5, 78.9]} zoom={5} style={{height:'100%', width:'100%'}} scrollWheelZoom={true}>
              <TileLayer attribution='&copy; OpenStreetMap contributors &copy; CARTO' url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png" />
              <TileLayer attribution='Tiles &copy; Esri' url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}" opacity={0.35} />
              <FlyTo center={center} />
              {filtered.map((d:any) => (
                <CircleMarker key={`d-${d.id}`} center={[d.lat, d.lon]} radius={Math.max(7, Math.min(18, d.area_ha/5))}
                  pathOptions={{color: riskColor[d.risk]||'#34d399', fillColor: riskColor[d.risk]||'#34d399', fillOpacity:0.35, weight:2}}>
                  <Popup>
                    <div style={{minWidth:220}}>
                      <div style={{fontWeight:700, marginBottom:6}}>{d.label}</div>
                      <div style={{fontSize:12, color:'#b7ccc4', marginBottom:8}}>{d.lat.toFixed(4)}, {d.lon.toFixed(4)}</div>
                      <div style={{display:'flex', gap:6, flexWrap:'wrap', marginBottom:8}}>
                        <span className={riskBadge(d.risk)}>{d.risk}</span>
                        <span className="badge badge-info">{(d.confidence*100).toFixed(0)}% conf.</span>
                      </div>
                      <div style={{fontSize:12, marginBottom:4}}>Area (est.): <b>{d.area_ha} ha</b></div>
                      <div style={{fontSize:12, marginBottom:8}}>Last seen: {fmtDate(d.last_seen)}</div>
                      <Link to={`/investigation/${d.id}`} style={{color:'#67e8c5'}}>Open investigation →</Link>
                    </div>
                  </Popup>
                </CircleMarker>
              ))}
              {showKnown && sites.map((s:any) => (
                <CircleMarker key={`k-${s.id}`} center={[s.lat, s.lon]} radius={6}
                  pathOptions={{color:'#5eead4', fillColor:'#5eead4', fillOpacity:0.15, weight:1.5, dashArray:'4 4'}}>
                  <Popup>
                    <div style={{minWidth:200}}>
                      <div style={{fontWeight:700, marginBottom:4}}>{s.name}</div>
                      <div style={{fontSize:12, color:'#b7ccc4', marginBottom:6}}>{s.region}, {s.country}</div>
                      <div style={{fontSize:11, marginBottom:8}}>Known/documented site (public record). Click "Analyze location" after searching to fetch real Sentinel-2 data.</div>
                      <button className="btn btn-sm" onClick={()=>{ setCenter([s.lat,s.lon]); setQ(s.name); setMsg(`Selected ${s.name}. Click "Analyze location" to fetch real Sentinel-2 imagery.`) }}>Select</button>
                    </div>
                  </Popup>
                </CircleMarker>
              ))}
            </MapContainer>
          </div>
          <div style={{display:'flex', gap:16, marginTop:10, fontSize:12, color:'var(--muted)', flexWrap:'wrap'}}>
            <span style={{display:'flex',alignItems:'center',gap:6}}><span style={{width:10,height:10,borderRadius:99,background:'#f43f5e'}}/>Critical</span>
            <span style={{display:'flex',alignItems:'center',gap:6}}><span style={{width:10,height:10,borderRadius:99,background:'#fb923c'}}/>High</span>
            <span style={{display:'flex',alignItems:'center',gap:6}}><span style={{width:10,height:10,borderRadius:99,background:'#fbbf24'}}/>Medium</span>
            <span style={{display:'flex',alignItems:'center',gap:6}}><span style={{width:10,height:10,borderRadius:99,background:'#34d399'}}/>Low</span>
            <span style={{display:'flex',alignItems:'center',gap:6}}><span style={{width:10,height:10,borderRadius:99,border:'1px dashed #5eead4'}}/>Known site (reference)</span>
            <span style={{marginLeft:'auto'}}>Basemap: © OpenStreetMap, © CARTO, © Esri</span>
          </div>
        </div>

        <div style={{display:'flex', flexDirection:'column', gap:14}}>
          <div className="panel" style={{padding:18}}>
            <div style={{fontWeight:650, marginBottom:10}}>Investigation panel</div>
            {selected ? (
              <div>
                <div style={{fontSize:13, color:'var(--muted)', marginBottom:10}}>Latest analysis</div>
                <div style={{fontWeight:600, fontSize:16, marginBottom:6}}>{selected.label || 'Potential Dumping Site'}</div>
                <div style={{display:'flex', gap:8, marginBottom:12}}>
                  <span className={riskBadge(selected.risk)}>{selected.risk}</span>
                  <span className="badge badge-info">{((selected.confidence||0)*100).toFixed(0)}% conf.</span>
                </div>
                <div style={{fontSize:13, lineHeight:1.9, color:'#cfe2da'}}>
                  <div><span style={{color:'var(--muted)'}}>Area (est.):</span> {selected.area_ha} ha</div>
                  <div><span style={{color:'var(--muted)'}}>Coords:</span> {selected.lat?.toFixed(4)}, {selected.lon?.toFixed(4)}</div>
                  <div><span style={{color:'var(--muted)'}}>Status:</span> {selected.status || 'requires_verification'}</div>
                  {selected.observation && <div><span style={{color:'var(--muted)'}}>Scene:</span> {selected.observation.capture_date}</div>}
                </div>
                {selected.observation?.thumbnail && <img src={selected.observation.thumbnail} alt="Sentinel-2 scene" style={{width:'100%', marginTop:12, borderRadius:10, border:'1px solid var(--line)', height:180, objectFit:'cover'}} />}
                {selected.id && <Link to={`/investigation/${selected.id}`} className="btn btn-primary btn-sm" style={{marginTop:12, width:'100%', justifyContent:'center'}}>Open full investigation</Link>}
                <p style={{fontSize:11, color:'#6f8a81', marginTop:10, lineHeight:1.6}}>Potential screening result. Not a confirmed illegal landfill.</p>
              </div>
            ) : (
              <div style={{color:'var(--muted)', fontSize:13, lineHeight:1.7}}>Click a marker, or search a location and run <b>Analyze location</b> to fetch real Sentinel-2 imagery and generate a screening result.</div>
            )}
          </div>

          <div className="panel" style={{padding:18}}>
            <div style={{fontWeight:650, marginBottom:10}}>Detections ({filtered.length})</div>
            <div style={{display:'flex', flexDirection:'column', gap:8, maxHeight:260, overflow:'auto', paddingRight:4}}>
              {filtered.length===0 && <div style={{fontSize:13, color:'var(--muted)'}}>No detections loaded. Run a scan from Dashboard or analyze a location.</div>}
              {filtered.map((d:any)=>(
                <button key={d.id} onClick={()=>{ setSelected(d); setCenter([d.lat,d.lon]) }} style={{textAlign:'left', padding:'10px 10px', borderRadius:10, border:'1px solid #1e2d29', background: selected?.id===d.id?'#162420':'#101816', cursor:'pointer', color:'inherit'}}>
                  <div style={{display:'flex', justifyContent:'space-between', gap:8}}><span style={{fontSize:13, fontWeight:600}}>#{d.id} {d.region||d.country||'Site'}</span><span className={riskBadge(d.risk)} style={{fontSize:10}}>{d.risk}</span></div>
                  <div style={{fontSize:11, color:'var(--muted)', marginTop:4}}>{d.lat.toFixed(3)}, {d.lon.toFixed(3)} · {d.area_ha} ha</div>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
