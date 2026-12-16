import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { CircleMarker, Circle, MapContainer, Popup, TileLayer, useMap, useMapEvents } from 'react-leaflet'
import { Link } from 'react-router-dom'
import { Search, LocateFixed, Layers3, X, MapPin, ScanEye, Radar, ScanSearch } from 'lucide-react'
import { api, fmtDate, riskBadge, riskColor } from '../api'
import { Badge, EmptyState, Panel, SectionHeader, Skeleton } from '../components/UI'
import ScanOverlay from '../components/ScanOverlay'
import { EASE, transition } from '../lib/motion'
import type { LatLngExpression } from 'leaflet'

const INDIA_CENTER: [number, number] = [22.5937, 78.9629]
const INDIA_BOUNDS: [[number, number], [number, number]] = [
  [6.0, 68.0],
  [37.5, 97.5],
]

function FlyTo({ center }: { center: [number, number] | null }) {
  const map = useMap()
  useEffect(() => {
    if (center) map.flyTo(center as LatLngExpression, 11, { duration: 1.2 })
  }, [center, map])
  return null
}

function MapReady() {
  const map = useMap()
  useEffect(() => {
    const fix = () => map.invalidateSize()
    const t = window.setTimeout(fix, 120)
    window.addEventListener('resize', fix)
    return () => {
      window.clearTimeout(t)
      window.removeEventListener('resize', fix)
    }
  }, [map])
  return null
}

type LayerKey = 'dark' | 'imagery' | 'streets'

const LAYERS: Record<LayerKey, { url: string; attribution: string; label: string }> = {
  dark: {
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}',
    attribution: 'Tiles &copy; Esri &mdash; Esri, DeLorme, NAVTEQ',
    label: 'Dark',
  },
  imagery: {
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    attribution: 'Tiles &copy; Esri &mdash; Source: Esri, Maxar, Earthstar Geographics',
    label: 'Imagery',
  },
  streets: {
    url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution: '&copy; OpenStreetMap contributors',
    label: 'Streets',
  },
}

function TileErrorHandler({ onFail }: { onFail: () => void }) {
  const fails = useRef(0)
  useMapEvents({
    tileerror() {
      fails.current += 1
      if (fails.current >= 3) onFail()
    },
  })
  return null
}

function BoundsTracker({ onChange }: { onChange: (b: any) => void }) {
  const map = useMapEvents({
    moveend() {
      const b = map.getBounds()
      onChange({ min_lat: b.getSouth(), max_lat: b.getNorth(), min_lon: b.getWest(), max_lon: b.getEast() })
    },
  })
  useEffect(() => {
    const b = map.getBounds()
    onChange({ min_lat: b.getSouth(), max_lat: b.getNorth(), min_lon: b.getWest(), max_lon: b.getEast() })
  }, [map, onChange])
  return null
}

export default function MapPage() {
  const [detections, setDetections] = useState<any[]>([])
  const [sites, setSites] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [q, setQ] = useState('')
  const [searching, setSearching] = useState(false)
  const [center, setCenter] = useState<[number, number] | null>(null)
  const [risk, setRisk] = useState('All')
  const [showKnown, setShowKnown] = useState(true)
  const [layer, setLayer] = useState<LayerKey>('dark')
  const [selected, setSelected] = useState<any>(null)
  const [err, setErr] = useState('')
  const [msg, setMsg] = useState('')
  const [scanOpen, setScanOpen] = useState(false)
  const [scanRunning, setScanRunning] = useState(false)
  const [scanError, setScanError] = useState('')
  const [scanContext, setScanContext] = useState('Fetching real Sentinel-2 imagery and running spectral screening')
  const [tileWarning, setTileWarning] = useState('')
  const [bounds, setBounds] = useState<any>(null)
  const reduced = useReducedMotion()

  const load = async () => {
    setLoading(true)
    try {
      const [d, k] = await Promise.all([api.detections({}), api.knownSites()])
      setDetections(d.detections || [])
      setSites(k.sites || [])
    } catch (e: any) {
      setErr(e.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  const filtered = useMemo(() => detections.filter((d) => risk === 'All' || d.risk === risk), [detections, risk])

  const doSearch = async (e: any) => {
    e.preventDefault()
    if (!q.trim()) return
    setSearching(true)
    setMsg('')
    try {
      const r = await api.geocode(q)
      if (r.results?.[0]) {
        const g = r.results[0]
        setCenter([g.lat, g.lon])
        setMsg(`Located: ${g.name}`)
      } else setMsg('No results found.')
    } catch (e: any) {
      setMsg('Search failed: ' + e.message)
    } finally {
      setSearching(false)
    }
  }

  const analyzeHere = async () => {
    if (!center) {
      setMsg('Search for a place or select a marker first.')
      return
    }
    setScanOpen(true)
    setScanRunning(true)
    setScanError('')
    setScanContext('Fetching a real Sentinel-2 scene and running spectral screening for the selected location')
    setMsg('')
    try {
      const r = await api.analyze({
        lat: center[0],
        lon: center[1],
        name: q || `Location ${center[0].toFixed(4)}, ${center[1].toFixed(4)}`,
      })
      setMsg(
        `Analysis complete: ${r.detection.risk} risk · ${(r.detection.confidence * 100).toFixed(0)}% confidence · ~${r.detection.area_ha} ha · ${r.observation.item_id} (${r.observation.capture_date}).`,
      )
      await load()
      setSelected({ ...r.detection, observation: r.observation, zone: r.zone })
      window.setTimeout(() => setScanOpen(false), 1700)
    } catch (e: any) {
      setScanError(e.message)
    } finally {
      setScanRunning(false)
    }
  }

  const scanIndiaSites = async () => {
    setScanOpen(true)
    setScanRunning(true)
    setScanError('')
    setScanContext('Scanning curated India reference waste sites with real Sentinel-2 observations (this can take a minute)')
    setMsg('')
    try {
      const r = await api.scanKnown({ country: 'India', limit: 12, max_cloud: 75 })
      const found = (r.results || []).length
      const errs = (r.errors || []).length
      setMsg(`India reference scan complete: ${found} site(s) analyzed${errs ? `, ${errs} could not be analyzed` : ''}. Results are screening indicators, not legal confirmation.`)
      await load()
      const top = (r.results || []).map((x: any) => x.detection).sort((a: any, b: any) => (b?.confidence || 0) - (a?.confidence || 0))[0]
      if (top) focus(top)
      window.setTimeout(() => setScanOpen(false), 1700)
    } catch (e: any) {
      setScanError(e.message)
    } finally {
      setScanRunning(false)
    }
  }

  const scanIndiaGrid = async () => {
    setScanOpen(true)
    setScanRunning(true)
    setScanError('')
    setScanContext('Sampling an India grid with real Sentinel-2 observations to surface potential hotspots (coarse screening, can take a few minutes)')
    setMsg('')
    try {
      const r = await api.scanGrid({ country: 'India', max_points: 8, step_km: 160, max_cloud: 75, min_confidence: 0.45 })
      const candidates = r.candidates || []
      setMsg(`India grid sample complete: ${r.scanned_points || 0} points scanned, ${candidates.length} candidate hotspot(s) surfaced for follow-up. Candidates are not confirmed illegal dumping.`)
      await load()
      const top = candidates[0]?.detection
      if (top) focus({ ...top, observation: candidates[0].observation, zone: candidates[0].zone })
      window.setTimeout(() => setScanOpen(false), 1700)
    } catch (e: any) {
      setScanError(e.message)
    } finally {
      setScanRunning(false)
    }
  }

  const scanVisibleArea = async () => {
    if (!bounds) { setMsg('Map bounds not ready yet.'); return }
    const latSpan = Math.abs(bounds.max_lat - bounds.min_lat)
    const lonSpan = Math.abs(bounds.max_lon - bounds.min_lon)
    if (latSpan > 12 || lonSpan > 12) {
      setMsg('Zoom into a smaller area (city/district) before scanning visible area. Large-area scans are limited for speed and API safety.')
      return
    }
    setScanOpen(true)
    setScanRunning(true)
    setScanError('')
    setScanContext('Sampling the visible map area with real Sentinel-2 observations to surface potential hotspots (sample scan, not full coverage)')
    setMsg('')
    try {
      const r = await api.scanGrid({ country: 'India', bounds, max_points: 8, step_km: Math.max(25, Math.round(latSpan * 18)), max_cloud: 75, min_confidence: 0.42 })
      const candidates = r.candidates || []
      setMsg(`Visible-area scan complete: ${r.scanned_points || 0} points sampled, ${candidates.length} candidate hotspot(s) found. Candidates require visual/field verification; not proof of illegal dumping.`)
      await load()
      const top = candidates[0]?.detection
      if (top) focus({ ...top, observation: candidates[0].observation, zone: candidates[0].zone })
      window.setTimeout(() => setScanOpen(false), 1700)
    } catch (e: any) {
      setScanError(e.message)
    } finally {
      setScanRunning(false)
    }
  }

  const focus = (d: any) => {
    setSelected(d)
    setCenter([Number(d.lat), Number(d.lon)])
  }

  const cycleLayer = () => {
    setTileWarning('')
    setLayer((l) => (l === 'dark' ? 'imagery' : l === 'imagery' ? 'streets' : 'dark'))
  }

  const handleTileFail = () => {
    setLayer((current) => {
      if (current === 'dark') {
        setTileWarning('Dark basemap tiles could not be loaded. Switched to Street map.')
        return 'streets'
      }
      if (current === 'streets') {
        setTileWarning('Street map tiles could not be loaded. Switched to satellite imagery.')
        return 'imagery'
      }
      setTileWarning('Satellite imagery tiles could not be loaded. Check your network connection.')
      return current
    })
  }

  return (
    <div>
      <SectionHeader
        kicker="Satellite explorer · India focus"
        title="India Satellite Map"
        description="India-first screening view. Use reference-site scan or area sampling to surface potential hotspots, then verify with real scene inspection and field evidence."
        action={
          <div className="flex flex-wrap items-center gap-2">
            <button className="btn btn-sm" onClick={() => setCenter(INDIA_CENTER)} title="Reset to India view">
              <MapPin size={14} /> India view
            </button>
            <button className="btn btn-sm" onClick={cycleLayer} title="Switch basemap">
              <Layers3 size={14} /> {LAYERS[layer].label}
            </button>
            <button className="btn btn-sm" onClick={scanIndiaSites} disabled={scanRunning} title="Scan curated India reference sites">
              <ScanSearch size={14} /> Scan India sites
            </button>
            <button className="btn btn-sm" onClick={scanIndiaGrid} disabled={scanRunning} title="Coarse India sample scan for hotspot candidates">
              <Radar size={14} /> Scan India grid
            </button>
            <button className="btn btn-sm" onClick={scanVisibleArea} disabled={scanRunning} title="Sample-scan visible map area for candidates">
              <ScanEye size={14} /> Scan visible area
            </button>
            <button className="btn btn-primary btn-sm" onClick={analyzeHere} disabled={!center || scanRunning}>
              <LocateFixed size={14} /> Analyze location
            </button>
          </div>
        }
      />

      <form onSubmit={doSearch} className="flex flex-wrap gap-2 mb-3">
        <div className="relative flex-1 min-w-[240px]">
          <Search size={15} className="absolute left-3 top-3 text-[var(--muted)]" />
          <input
            className="input !pl-9"
            placeholder="Search a place — e.g. Ghazipur Delhi, Lagos, Manila..."
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </div>
        <button className="btn" type="submit" disabled={searching}>{searching ? 'Locating…' : 'Search'}</button>
        <select className="input !w-[170px]" value={risk} onChange={(e) => setRisk(e.target.value)}>
          {['All', 'Critical', 'High', 'Medium', 'Low'].map((r) => (
            <option key={r} value={r}>{r === 'All' ? 'All risk levels' : r}</option>
          ))}
        </select>
        <label className="flex items-center gap-2 text-[12px] text-[var(--muted)] px-1">
          <input type="checkbox" checked={showKnown} onChange={(e) => setShowKnown(e.target.checked)} />
          Reference sites
        </label>
      </form>

      <AnimatePresence>
        {msg && (
          <motion.div
            className="mb-3 rounded-xl border border-[rgba(94,234,212,.25)] bg-[rgba(52,211,153,.07)] px-4 py-3 text-[12px] text-[#c6f0e2]"
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
          >
            {msg}
          </motion.div>
        )}
        {err && (
          <motion.div
            className="mb-3 rounded-xl border border-[rgba(244,63,94,.3)] bg-[rgba(244,63,94,.08)] px-4 py-3 text-[12px] text-[#fecdd3]"
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
          >
            Error: {err}
          </motion.div>
        )}
      </AnimatePresence>

      <div className="grid xl:grid-cols-[minmax(0,1fr)_360px] gap-4 items-start">
        <div className="min-w-0">
          <div className="relative map-wrap h-[560px] md:h-[620px]">
            <MapContainer
              center={INDIA_CENTER}
              zoom={5}
              minZoom={4}
              maxZoom={18}
              maxBounds={INDIA_BOUNDS}
              maxBoundsViscosity={0.8}
              style={{ height: '100%', width: '100%' }}
              scrollWheelZoom
            >
              <TileLayer
                key={layer}
                url={LAYERS[layer].url}
                attribution={LAYERS[layer].attribution}
                opacity={layer === 'imagery' ? 0.9 : 1}
              />
              <TileErrorHandler key={`err-${layer}`} onFail={handleTileFail} />
              <MapReady />
              <BoundsTracker onChange={setBounds} />
              <FlyTo center={center} />

              {selected && (
                <Circle
                  center={[Number(selected.lat), Number(selected.lon)]}
                  radius={Math.max(900, Number(selected.area_ha || 1) * 130)}
                  pathOptions={{
                    color: riskColor(selected.risk),
                    weight: 1.5,
                    fillOpacity: 0.05,
                    dashArray: '6 6',
                    className: 'eco-boundary',
                  }}
                />
              )}

              {filtered.map((d) => (
                <CircleMarker
                  key={`d-${d.id}`}
                  center={[Number(d.lat), Number(d.lon)]}
                  radius={Math.max(7, Math.min(18, Number(d.area_ha) / 5))}
                  pathOptions={{
                    color: riskColor(d.risk),
                    fillColor: riskColor(d.risk),
                    fillOpacity: 0.38,
                    weight: 2,
                    className: `eco-marker ${selected?.id === d.id ? 'eco-marker-selected' : ''}`,
                  }}
                  eventHandlers={{ click: () => focus(d) }}
                >
                  <Popup>
                    <div style={{ minWidth: 220 }}>
                      <div className="font-semibold mb-1.5">{d.label}</div>
                      <div className="mono text-[11px] text-[var(--muted)] mb-2">{Number(d.lat).toFixed(4)}, {Number(d.lon).toFixed(4)}</div>
                      <div className="flex gap-2 flex-wrap mb-2">
                        <Badge level={d.risk} />
                        <span className="badge badge-info">{(d.confidence * 100).toFixed(0)}% conf.</span>
                      </div>
                      <div className="text-[12px] mb-1">Est. area: <b>{d.area_ha} ha</b></div>
                      <div className="text-[12px] mb-1">AI dump probability: <b>{d.ai_dump_probability != null ? `${(Number(d.ai_dump_probability)*100).toFixed(0)}%` : 'n/a'}</b></div>
                      <div className="text-[12px] mb-2">Last seen: {fmtDate(d.last_seen)}</div>
                      <Link to={`/investigation/${d.id}`} className="no-underline text-[var(--accent-2)]">Open investigation →</Link>
                    </div>
                  </Popup>
                </CircleMarker>
              ))}

              {showKnown &&
                sites.map((s) => (
                  <CircleMarker
                    key={`k-${s.id}`}
                    center={[Number(s.lat), Number(s.lon)]}
                    radius={6}
                    pathOptions={{
                      color: '#5eead4',
                      fillColor: '#5eead4',
                      fillOpacity: 0.14,
                      weight: 1.5,
                      dashArray: '4 4',
                      className: 'eco-marker',
                    }}
                    eventHandlers={{
                      click: () => {
                        const c: [number, number] = [Number(s.lat), Number(s.lon)]
                        setCenter(c)
                        setQ(s.name)
                        setSelected({ ...s, label: s.name, risk: 'Reference', confidence: 0, area_ha: null, status: 'reference_site', isReference: true })
                        setMsg(`Selected ${s.name}. Now click "Analyze location" to fetch real Sentinel-2 data and run AI screening.`)
                      },
                    }}
                  >
                    <Popup>
                      <div style={{ minWidth: 210 }}>
                        <div className="font-semibold mb-1">{s.name}</div>
                        <div className="text-[11px] text-[var(--muted)] mb-2">{s.region}, {s.country}</div>
                        <div className="text-[11px] text-[var(--faint)] mb-2">Publicly documented reference site (not proof of illegal dumping).</div>
                        <button
                          className="btn btn-sm"
                          onClick={() => {
                            const c: [number, number] = [Number(s.lat), Number(s.lon)]
                            setCenter(c)
                            setQ(s.name)
                            setSelected({ ...s, label: s.name, risk: 'Reference', confidence: 0, area_ha: null, status: 'reference_site', isReference: true })
                            setMsg(`Selected ${s.name}. Now click "Analyze location" to fetch real Sentinel-2 data and run AI screening.`)
                          }}
                        >
                          Select site
                        </button>
                      </div>
                    </Popup>
                  </CircleMarker>
                ))}
            </MapContainer>

            <AnimatePresence>
              {loading && (
                <motion.div
                  className="absolute inset-0 z-[500] bg-[#060b0f]/80 backdrop-blur-sm flex items-center justify-center"
                  initial={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                >
                  <div className="text-center">
                    <Skeleton className="h-8 w-8 !rounded-full mx-auto mb-3" />
                    <div className="mono text-[10px] tracking-[0.16em] text-[var(--muted)]">INITIALIZING MAP LAYERS</div>
                  </div>
                </motion.div>
              )}
              {tileWarning && (
                <motion.div
                  className="absolute top-3 left-3 right-3 z-[500] rounded-xl border border-[rgba(251,191,36,.3)] bg-[rgba(251,191,36,.08)] px-3 py-2 text-[11px] text-[#fde68a] backdrop-blur-md"
                  initial={{ opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                >
                  {tileWarning}
                </motion.div>
              )}
            </AnimatePresence>

            <div className="absolute left-3 bottom-8 z-[500] flex flex-wrap gap-2.5 rounded-xl border border-[var(--line)] bg-[rgba(6,11,15,.8)] px-3 py-2 backdrop-blur-md">
              {[
                ['#f43f5e', 'Critical'],
                ['#fb923c', 'High'],
                ['#fbbf24', 'Medium'],
                ['#34d399', 'Low'],
                ['#5eead4', 'Reference'],
              ].map(([c, l]) => (
                <span key={l} className="flex items-center gap-1.5 text-[10px] text-[var(--muted)]">
                  <span className="w-2 h-2 rounded-full" style={{ background: c, boxShadow: `0 0 8px ${c}` }} /> {l}
                </span>
              ))}
            </div>
          </div>
          <div className="text-[10px] text-[var(--faint)] mt-2.5 leading-relaxed">
            Basemap: © OpenStreetMap contributors, © Esri (World Imagery). Detection boundaries are screening estimates drawn from analysis results — not surveyed perimeters.
          </div>
        </div>

        <div className="flex flex-col gap-3">
          <AnimatePresence mode="wait">
            {selected ? (
              <motion.div
                key={`panel-${selected.id}`}
                initial={reduced ? false : { opacity: 0, x: 24 }}
                animate={{ opacity: 1, x: 0 }}
                exit={reduced ? { opacity: 0 } : { opacity: 0, x: 18 }}
                transition={{ duration: reduced ? 0 : 0.32, ease: EASE }}
              >
                <Panel className="p-5">
                  <div className="flex items-start justify-between gap-3 mb-4">
                    <div>
                      <div className="kicker mb-2">Intelligence panel</div>
                      <div className="font-display text-[16px] font-semibold">{selected.label || 'Potential Dumping Site'}</div>
                    </div>
                    <button className="icon-btn !w-7 !h-7" onClick={() => setSelected(null)} aria-label="Close panel"><X size={13} /></button>
                  </div>
                  <div className="flex gap-2 flex-wrap mb-4">
                    <Badge level={selected.risk} />
                    <span className="badge badge-info">{((selected.confidence || 0) * 100).toFixed(0)}% confidence</span>
                    <span className="badge badge-neutral">{selected.status || 'requires_verification'}</span>
                  </div>
                  <div className="space-y-2 text-[12.5px]">
                    {!selected.isReference && <Row k="Prediction" v={selected.ai_dump_probability != null ? (Number(selected.ai_dump_probability) >= 0.5 ? 'Likely illegal dumping (screening)' : 'Unlikely illegal dumping (screening)') : 'Screening result'} />}
                    {!selected.isReference && <Row k="AI dump probability" v={selected.ai_dump_probability != null ? `${(Number(selected.ai_dump_probability)*100).toFixed(1)}%` : 'n/a'} />}
                    <Row k="Coordinates" v={`${Number(selected.lat).toFixed(5)}, ${Number(selected.lon).toFixed(5)}`} />
                    <Row k="Est. area" v={selected.area_ha != null ? `${selected.area_ha} ha` : 'Run analysis'} />
                    <Row k="Last seen" v={selected.last_seen ? fmtDate(selected.last_seen) : (selected.isReference ? 'Not analyzed yet' : 'n/a')} />
                    {selected.observation && <Row k="Scene" v={selected.observation.capture_date} />}
                  </div>
                  {selected.observation?.thumbnail && (
                    <motion.img
                      src={selected.observation.thumbnail}
                      alt="Sentinel-2 scene"
                      className="w-full h-[170px] object-cover rounded-xl border border-[var(--line)] mt-4"
                      initial={{ opacity: 0, scale: 1.03 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={transition(0.4)}
                    />
                  )}
                  {selected.id && !selected.isReference && (
                    <Link to={`/investigation/${selected.id}`} className="btn btn-primary btn-sm w-full mt-4">
                      Open full investigation
                    </Link>
                  )}
                  {selected.isReference && (
                    <button className="btn btn-primary btn-sm w-full mt-4" onClick={analyzeHere}>
                      Analyze this site
                    </button>
                  )}
                  <p className="text-[10px] text-[var(--faint)] mt-3 mb-0 leading-relaxed">
                    Potential screening result. Field verification required.
                  </p>
                </Panel>
              </motion.div>
            ) : (
              <motion.div key="empty" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                <Panel className="p-5">
                  <EmptyState
                    icon={<MapPin size={25} />}
                    title="Select a marker"
                    description="Click a detection or reference site to focus the map and open its intelligence panel."
                  />
                </Panel>
              </motion.div>
            )}
          </AnimatePresence>

          <Panel className="p-5">
            <div className="flex items-center justify-between gap-2 mb-3">
              <div className="font-semibold text-[13px]">Detections <span className="text-[var(--muted)] font-normal">({filtered.length})</span></div>
              <ScanEye size={15} className="text-[var(--accent-2)]" />
            </div>
            <div className="flex flex-col gap-2 max-h-[300px] overflow-y-auto pr-1">
              {filtered.length === 0 && <div className="text-[12px] text-[var(--muted)] py-3">No detections match this filter.</div>}
              {filtered.map((d, i) => (
                <motion.button
                  key={d.id}
                  onClick={() => focus(d)}
                  className={`text-left w-full rounded-xl px-3 py-2.5 border transition-colors ${
                    selected?.id === d.id ? 'border-[rgba(94,234,212,.35)] bg-[rgba(52,211,153,.09)]' : 'border-[var(--line)] bg-[rgba(255,255,255,.018)]'
                  }`}
                  initial={reduced ? false : { opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={transition(0.28, i * 0.025)}
                  whileHover={{ x: 2 }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[12.5px] font-medium truncate">#{d.id} {d.region || d.country || 'Site'}</span>
                    <span className={`badge ${riskBadge(d.risk).split(' ')[1]}`} style={{ fontSize: 9 }}>{d.risk}</span>
                  </div>
                  <div className="mono text-[10px] text-[var(--muted)] mt-1.5">
                    {Number(d.lat).toFixed(3)}, {Number(d.lon).toFixed(3)} · {d.area_ha} ha
                  </div>
                </motion.button>
              ))}
            </div>
          </Panel>

          <div className="flex items-center gap-2 text-[10.5px] text-[var(--faint)] px-1">
            <Radar size={13} className="text-[var(--accent)]" /> AI screening on real Sentinel-2 ? predicts dumping likelihood (not legal proof)
          </div>
        </div>
      </div>

      <ScanOverlay
        open={scanOpen}
        running={scanRunning}
        error={scanError}
        onClose={() => setScanOpen(false)}
        context={scanContext}
      />
    </div>
  )
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex justify-between gap-4 border-b border-[var(--line)] pb-2">
      <span className="text-[var(--muted)]">{k}</span>
      <span className="text-right mono text-[11.5px]">{v}</span>
    </div>
  )
}
