import { Routes, Route, NavLink, useLocation } from 'react-router-dom'
import { Radar, LayoutDashboard, Map, GitCompareArrows, Bell, MapPinned, FileText, Users, Settings, Menu, X, Leaf } from 'lucide-react'
import { useEffect, useState } from 'react'
import Landing from './pages/Landing'
import Dashboard from './pages/Dashboard'
import MapPage from './pages/MapPage'
import Compare from './pages/Compare'
import Alerts from './pages/Alerts'
import Zones from './pages/Zones'
import Reports from './pages/Reports'
import Community from './pages/Community'
import SettingsPage from './pages/SettingsPage'
import Investigation from './pages/Investigation'
import { api } from './api'

const nav = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/map', label: 'Satellite Map', icon: Map },
  { to: '/compare', label: 'Change Lab', icon: GitCompareArrows },
  { to: '/alerts', label: 'Alerts', icon: Bell },
  { to: '/zones', label: 'Monitoring Zones', icon: MapPinned },
  { to: '/reports', label: 'Reports', icon: FileText },
  { to: '/community', label: 'Community', icon: Users },
  { to: '/settings', label: 'Settings', icon: Settings },
]

function Shell({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false)
  const [unread, setUnread] = useState(0)
  const loc = useLocation()
  useEffect(() => { setOpen(false) }, [loc.pathname])
  useEffect(() => { api.alerts({ unread: 'true' }).then(d => setUnread((d.alerts||[]).length)).catch(()=>{}) }, [loc.pathname])
  return (
    <div style={{display:'flex', minHeight:'100vh', background:'var(--bg)'}}>
      <aside className="glass" style={{width:260, flexShrink:0, borderRight:'1px solid var(--line)', padding:'20px 14px', display: open? 'flex':'flex', flexDirection:'column', position:'sticky', top:0, height:'100vh'}}>
        <a href="/" style={{display:'flex', alignItems:'center', gap:10, padding:'8px 10px', marginBottom:24, textDecoration:'none', color:'inherit'}}>
          <div style={{width:36, height:36, borderRadius:10, background:'linear-gradient(135deg,#1a6a52,#34d399)', display:'flex', alignItems:'center', justifyContent:'center', color:'#06281d'}}>
            <Radar size={20} />
          </div>
          <div>
            <div style={{fontWeight:700, fontSize:18, letterSpacing:'-0.01em'}}>EcoEye</div>
            <div style={{fontSize:10, color:'var(--muted)', fontFamily:'var(--mono)', letterSpacing:'0.08em'}}>ENVIRONMENTAL INTEL</div>
          </div>
        </a>
        <div className="kicker" style={{padding:'0 12px', marginBottom:10}}>Platform</div>
        <nav style={{display:'flex', flexDirection:'column', gap:4}}>
          {nav.map(n => {
            const Icon = n.icon
            return (
              <NavLink key={n.to} to={n.to} style={({isActive})=>({
                display:'flex', alignItems:'center', gap:12, padding:'10px 12px', borderRadius:10, textDecoration:'none',
                color: isActive? '#eafff8':'#9fb5ad', background: isActive? 'rgba(52,211,153,0.10)':'transparent',
                border: isActive? '1px solid rgba(52,211,153,0.18)':'1px solid transparent', fontSize:14, fontWeight: isActive?600:500,
              })}>
                <Icon size={17} />
                <span style={{flex:1}}>{n.label}</span>
                {n.to==='/alerts' && unread>0 && <span style={{background:'#f43f5e', color:'white', fontSize:10, fontWeight:700, padding:'2px 7px', borderRadius:999}}>{unread}</span>}
              </NavLink>
            )
          })}
        </nav>
        <div style={{marginTop:'auto', padding:'16px 12px', borderTop:'1px solid var(--line)'}}>
          <div style={{display:'flex', alignItems:'center', gap:8, fontSize:12, color:'var(--muted)'}}>
            <span className="pulse-dot" /> Live monitoring active
          </div>
          <div style={{fontSize:11, color:'#6f8a81', marginTop:8, lineHeight:1.6}}>Real Sentinel-2 data via Copernicus/ESA (Earth Search STAC). Detections are screening estimates, not confirmations.</div>
        </div>
      </aside>
      <div style={{flex:1, minWidth:0}}>
        <header className="glass" style={{height:64, display:'flex', alignItems:'center', justifyContent:'space-between', padding:'0 28px', borderBottom:'1px solid var(--line)', position:'sticky', top:0, zIndex:20}}>
          <div style={{display:'flex', alignItems:'center', gap:14}}>
            <button className="btn btn-ghost btn-sm" style={{display:'none'}} onClick={()=>setOpen(!open)}>{open?<X size={18}/>:<Menu size={18}/>}</button>
            <div>
              <div style={{fontSize:14, fontWeight:600, color:'#dcebe6'}}>{nav.find(n=>loc.pathname.startsWith(n.to))?.label || 'EcoEye'}</div>
              <div style={{fontSize:11, color:'var(--muted)'}}>Satellite-powered landfill intelligence</div>
            </div>
          </div>
          <div style={{display:'flex', alignItems:'center', gap:10}}>
            <span className="badge badge-info"><Leaf size={12}/> Sentinel-2 L2A</span>
            <a className="btn btn-sm" href="/map">Open Map</a>
          </div>
        </header>
        <main style={{padding:28}} className="fade-in" key={loc.pathname}>
          {children}
        </main>
      </div>
    </div>
  )
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/dashboard" element={<Shell><Dashboard /></Shell>} />
      <Route path="/map" element={<Shell><MapPage /></Shell>} />
      <Route path="/compare" element={<Shell><Compare /></Shell>} />
      <Route path="/alerts" element={<Shell><Alerts /></Shell>} />
      <Route path="/zones" element={<Shell><Zones /></Shell>} />
      <Route path="/reports" element={<Shell><Reports /></Shell>} />
      <Route path="/community" element={<Shell><Community /></Shell>} />
      <Route path="/settings" element={<Shell><SettingsPage /></Shell>} />
      <Route path="/investigation/:id" element={<Shell><Investigation /></Shell>} />
    </Routes>
  )
}
