export default function SettingsPage() {
  return (
    <div style={{maxWidth:900}}>
      <div style={{marginBottom:20}}>
        <div className="kicker" style={{marginBottom:6}}>Configuration</div>
        <h1 style={{fontSize:28, margin:0}}>Settings & Transparency</h1>
        <p style={{color:'var(--muted)', margin:'8px 0 0', fontSize:14}}>How EcoEye works, data sources, and limitations.</p>
      </div>
      <div style={{display:'flex', flexDirection:'column', gap:16}}>
        <div className="panel" style={{padding:22}}>
          <h3 style={{margin:'0 0 10px'}}>Data sources (real)</h3>
          <ul style={{margin:0, paddingLeft:18, lineHeight:1.9, color:'#d7e7e1'}}>
            <li><b>Sentinel-2 Level-2A</b> (Copernicus/ESA) — fetched live via the Earth Search STAC API (<code>https://earth-search.aws.element84.com/v1</code>, collection <code>sentinel-2-l2a</code>). Each observation stores item ID, capture date, cloud cover, bbox, and asset links.</li>
            <li><b>OpenStreetMap / Nominatim</b> — geocoding and map context (roads, settlements, water bodies) via OSM tiles and Nominatim search.</li>
            <li><b>Known site reference list</b> — a curated set of publicly documented landfill coordinates (OSM/Wikipedia/public records) used as monitoring seeds; clearly labeled.</li>
          </ul>
        </div>
        <div className="panel" style={{padding:22}}>
          <h3 style={{margin:'0 0 10px'}}>Detection model (transparent)</h3>
          <p style={{margin:0, lineHeight:1.8, color:'#d7e7e1'}}>
            <b>ecoeye-baseline-v1-spectral</b> — a screening heuristic that downloads the real Sentinel-2 visual asset for the selected scene and computes pixel-level proxies (greenness/NDVI-proxy, brownness, grayness, brightness, texture). It combines these with scene cloud cover and known-site context to produce a <b>confidence score</b> and <b>risk level</b>.
          </p>
          <p style={{margin:'10px 0 0', lineHeight:1.8, color:'#fcd9a6'}}>
            This is <b>not</b> a trained landfill segmentation model and <b>not</b> ground truth. Outputs are labeled “Potential Dumping Site” and require field verification. A production upgrade path is to train a U-Net/segmentation model on labeled landfill masks (e.g., Sentinel-2 + OSM/curated labels) and replace the <code>analyze_image</code> scorer.
          </p>
        </div>
        <div className="panel" style={{padding:22}}>
          <h3 style={{margin:'0 0 10px'}}>Environment variables</h3>
          <pre style={{margin:0, fontFamily:'var(--mono)', fontSize:12, color:'#b7ccc4', lineHeight:1.8, whiteSpace:'pre-wrap'}}>{`ECOEYE_DB_URL=sqlite+aiosqlite:///./ecoeye.db
MPC_API_KEY=                # optional (Earth Search used by default)
NASA_EARTHDATA_TOKEN=       # optional (for NASA dataset integrations)
SMTP_HOST=                  # optional email alerts
SMTP_PORT=587
SMTP_USER=
SMTP_PASSWORD=
SMTP_FROM=
ALERT_EMAIL_TO=
FRONTEND_ORIGIN=http://localhost:5173
VITE_API_BASE=http://localhost:8000   # frontend (dev proxy handles /api)`}</pre>
        </div>
        <div className="panel" style={{padding:22}}>
          <h3 style={{margin:'0 0 10px'}}>Limitations & honesty</h3>
          <ul style={{margin:0, paddingLeft:18, lineHeight:1.9, color:'#d7e7e1'}}>
            <li>No result is a confirmed illegal landfill — only “potential / requires verification”.</li>
            <li>Area values are heuristic estimates, not surveyed measurements.</li>
            <li>Cloud cover and seasonality affect spectral signals.</li>
            <li>Real-time means “latest available satellite pass”, not continuous live video.</li>
            <li>Every detection stores its model version and source observation metadata.</li>
          </ul>
        </div>
      </div>
    </div>
  )
}
