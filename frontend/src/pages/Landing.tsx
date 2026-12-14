import { Link } from 'react-router-dom'
import { Radar, ArrowRight, Satellite, ShieldAlert, Globe2, Activity, Eye, ChevronRight, MapPin } from 'lucide-react'
import { useEffect, useState } from 'react'
import { api } from '../api'

export default function Landing() {
  const [stats, setStats] = useState<any>(null)
  const [sites, setSites] = useState<any[]>([])
  useEffect(() => { api.stats().then(setStats).catch(()=>{}); api.knownSites().then(d=>setSites((d.sites||[]).slice(0,6))).catch(()=>{}) }, [])
  const t = stats?.totals || {}
  return (
    <div style={{minHeight:'100vh', background:'var(--bg)', color:'var(--text)'}}>
      <header style={{display:'flex', justifyContent:'space-between', alignItems:'center', padding:'20px 40px', borderBottom:'1px solid var(--line)', position:'sticky', top:0, background:'rgba(10,15,13,0.85)', backdropFilter:'blur(10px)', zIndex:20}}>
        <div style={{display:'flex', alignItems:'center', gap:10}}>
          <div style={{width:38, height:38, borderRadius:10, background:'linear-gradient(135deg,#1a6a52,#34d399)', display:'flex', alignItems:'center', justifyContent:'center', color:'#06281d'}}><Radar size={20}/></div>
          <span style={{fontWeight:700, fontSize:20}}>EcoEye</span>
        </div>
        <div style={{display:'flex', gap:10, alignItems:'center'}}>
          <a className="btn btn-ghost btn-sm" href="#how">How it works</a>
          <a className="btn btn-ghost btn-sm" href="#coverage">Coverage</a>
          <Link className="btn btn-primary btn-sm" to="/dashboard">Open Platform <ArrowRight size={15}/></Link>
        </div>
      </header>

      <section style={{padding:'88px 40px 40px', maxWidth:1280, margin:'0 auto', display:'grid', gridTemplateColumns:'1.1fr 0.9fr', gap:40, alignItems:'center'}}>
        <div>
          <div className="kicker" style={{marginBottom:16, display:'flex', alignItems:'center', gap:10}}><span className="pulse-dot"/> Real-time satellite environmental intelligence</div>
          <h1 style={{fontSize:58, lineHeight:1.02, letterSpacing:'-0.035em', margin:'0 0 22px', fontWeight:700}}>
            See waste the<br/><span style={{color:'var(--accent)'}}>planet can't hide.</span>
          </h1>
          <p style={{fontSize:18, lineHeight:1.75, color:'#b7ccc4', maxWidth:640, margin:'0 0 30px'}}>
            EcoEye uses real Sentinel-2 satellite imagery and AI-powered spectral analysis to detect potential landfill sites,
            track expansion over time, and alert authorities before dumping becomes a crisis. Built on open Copernicus data — transparent, global, verifiable.
          </p>
          <div style={{display:'flex', gap:12, flexWrap:'wrap'}}>
            <Link className="btn btn-primary" to="/dashboard">Launch Dashboard <ArrowRight size={16}/></Link>
            <Link className="btn" to="/map">Explore Live Map <Globe2 size={16}/></Link>
          </div>
          <div style={{display:'flex', gap:28, marginTop:36, flexWrap:'wrap'}}>
            {[['Real data','Sentinel-2 L2A / ESA'],['Global','Known sites + any coordinates'],['Transparent','Confidence & limits shown']].map(([a,b])=>(
              <div key={a}><div style={{fontSize:13, fontWeight:600, color:'#e6f2ec'}}>{a}</div><div style={{fontSize:12, color:'var(--muted)', marginTop:4}}>{b}</div></div>
            ))}
          </div>
        </div>
        <div className="panel" style={{padding:0, overflow:'hidden', position:'relative', minHeight:420}}>
          <div style={{position:'absolute', inset:0, background:'radial-gradient(ellipse at 70% 30%, rgba(52,211,153,0.18), transparent 55%), radial-gradient(ellipse at 20% 80%, rgba(94,234,212,0.10), transparent 50%), linear-gradient(180deg,#101a17,#0a100e)'}} />
          <svg viewBox="0 0 600 420" style={{position:'absolute', inset:0, width:'100%', height:'100%', opacity:0.55}}>
            <defs>
              <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse"><path d="M 40 0 L 0 0 0 40" fill="none" stroke="#2a3d36" strokeWidth="0.6"/></pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#grid)" />
            {[{x:320,y:160,r:46,c:'#f43f5e'},{x:180,y:250,r:28,c:'#fb923c'},{x:440,y:290,r:22,c:'#fbbf24'},{x:140,y:130,r:18,c:'#fb923c'},{x:480,y:120,r:16,c:'#fbbf24'}].map((p,i)=>(
              <g key={i}>
                <circle cx={p.x} cy={p.y} r={p.r} fill={p.c} fillOpacity="0.08" stroke={p.c} strokeOpacity="0.5" />
                <circle cx={p.x} cy={p.y} r={p.r*0.35} fill={p.c} fillOpacity="0.25" />
                <circle cx={p.x} cy={p.y} r="3" fill={p.c} />
                <line x1={p.x+p.r*0.4} y1={p.y-p.r*0.4} x2={p.x+p.r+30} y2={p.y-p.r-10} stroke={p.c} strokeOpacity="0.5" strokeWidth="1"/>
              </g>
            ))}
            <path d="M40 340 C 120 320, 180 360, 260 330 S 420 280, 560 300" fill="none" stroke="#34d399" strokeWidth="1.5" strokeOpacity="0.5" />
          </svg>
          <div style={{position:'absolute', left:20, bottom:20, right:20, display:'flex', gap:10}}>
            {[{l:'Detections',v:t.detections??'—'},{l:'High priority',v:t.high_priority??'—'},{l:'Observations',v:t.satellite_observations??'—'}].map(s=>(
              <div key={s.l} className="glass" style={{flex:1, padding:'14px 16px', borderRadius:12}}>
                <div style={{fontSize:22, fontWeight:700}}>{s.v}</div>
                <div style={{fontSize:11, color:'var(--muted)', marginTop:4}}>{s.l}</div>
              </div>
            ))}
          </div>
          <div style={{position:'absolute', top:18, right:18}} className="badge badge-info"><span className="pulse-dot" style={{width:6,height:6}}/> LIVE SENTINEL-2 FEED</div>
        </div>
      </section>

      <section style={{padding:'20px 40px 10px', maxWidth:1280, margin:'0 auto'}}>
        <div style={{display:'grid', gridTemplateColumns:'repeat(4,1fr)', gap:16}}>
          {[
            {icon:Satellite, t:'Real satellite imagery', d:'Fetches actual Sentinel-2 L2A scenes via Copernicus/ESA Earth Search STAC for any location on Earth.'},
            {icon:Eye, t:'AI spectral screening', d:'Analyzes real image pixels for low vegetation, bare-surface and waste-like spectral signatures. Transparent confidence.'},
            {icon:Activity, t:'Change detection', d:'Compares two real observations across dates to flag expansion, new disturbance, and area change.'},
            {icon:ShieldAlert, t:'Actionable alerts', d:'Generates prioritized alerts with evidence, coordinates, and recommended next steps — never false certainty.'},
          ].map(f=>{ const I=f.icon; return (
            <div key={f.t} className="panel" style={{padding:24}}>
              <div style={{width:42, height:42, borderRadius:12, background:'rgba(52,211,153,0.1)', color:'var(--accent)', display:'flex', alignItems:'center', justifyContent:'center', marginBottom:14}}><I size={20}/></div>
              <div style={{fontWeight:650, marginBottom:8, fontSize:16}}>{f.t}</div>
              <div style={{fontSize:13, color:'var(--muted)', lineHeight:1.7}}>{f.d}</div>
            </div>
          )})}
        </div>
      </section>

      <section id="how" style={{padding:'60px 40px', maxWidth:1280, margin:'0 auto'}}>
        <div className="kicker" style={{marginBottom:10}}>How it works</div>
        <h2 style={{fontSize:36, margin:'0 0 26px', letterSpacing:'-0.02em'}}>From satellite pass to action.</h2>
        <div style={{display:'grid', gridTemplateColumns:'repeat(4,1fr)', gap:0}} className="panel">
          {[['01','Select area','Pick any location or a known landfill site. Draw a monitoring zone.'],['02','Fetch real imagery','EcoEye pulls the latest cloud-filtered Sentinel-2 L2A scene from Earth Search.'],['03','Analyze & compare','Pixel spectral analysis flags waste-like signatures; two-date compare shows change.'],['04','Alert & act','Risk-ranked alerts with evidence drive field verification and response.']].map((s,i)=>(
            <div key={s[0]} style={{padding:28, borderRight:i<3?'1px solid var(--line)':'none'}}>
              <div style={{fontFamily:'var(--mono)', color:'var(--accent)', fontSize:13, marginBottom:14}}>{s[0]}</div>
              <div style={{fontWeight:650, fontSize:17, marginBottom:8}}>{s[1]}</div>
              <div style={{fontSize:13, color:'var(--muted)', lineHeight:1.7}}>{s[2]}</div>
            </div>
          ))}
        </div>
      </section>

      <section id="coverage" style={{padding:'10px 40px 70px', maxWidth:1280, margin:'0 auto'}}>
        <div style={{display:'flex', justifyContent:'space-between', alignItems:'end', marginBottom:18}}>
          <div><div className="kicker" style={{marginBottom:10}}>Real monitored locations</div>
          <h2 style={{fontSize:32, margin:0, letterSpacing:'-0.02em'}}>Known landfill sites (live satellite lookup)</h2></div>
          <Link className="btn btn-sm" to="/map">See all on map <ChevronRight size={15}/></Link>
        </div>
        <div style={{display:'grid', gridTemplateColumns:'repeat(3,1fr)', gap:14}}>
          {sites.map((s:any)=>(
            <div key={s.id} className="panel" style={{padding:18, display:'flex', gap:14, alignItems:'flex-start'}}>
              <div style={{width:36, height:36, borderRadius:10, background:'rgba(251,146,60,0.12)', color:'#fdba74', display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0}}><MapPin size={17}/></div>
              <div>
                <div style={{fontWeight:600, fontSize:15}}>{s.name}</div>
                <div style={{fontSize:12, color:'var(--muted)', marginTop:4}}>{s.region}, {s.country}</div>
                <div style={{fontSize:11, color:'#6f8a81', marginTop:6, fontFamily:'var(--mono)'}}>{s.lat.toFixed(4)}, {s.lon.toFixed(4)}</div>
              </div>
              <span className="badge badge-medium" style={{marginLeft:'auto'}}>known site</span>
            </div>
          ))}
        </div>
        <p style={{fontSize:12, color:'#6f8a81', marginTop:16, lineHeight:1.7}}>Coordinates from public records / OpenStreetMap / Wikipedia. Satellite observations fetched live from Copernicus Sentinel-2. Labels indicate "potential" detections — field verification required.</p>
      </section>

      <footer style={{borderTop:'1px solid var(--line)', padding:'28px 40px', display:'flex', justifyContent:'space-between', alignItems:'center', color:'var(--muted)', fontSize:13}}>
        <div style={{display:'flex', alignItems:'center', gap:10}}><Radar size={16} color="var(--accent)"/><span style={{fontWeight:600, color:'#d7e7e1'}}>EcoEye</span><span>· Built for environmental accountability</span></div>
        <div>Data: Copernicus Sentinel-2 (ESA) · Earth Search STAC · OpenStreetMap</div>
      </footer>
    </div>
  )
}
