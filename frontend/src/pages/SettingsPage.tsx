import { motion, useReducedMotion } from 'framer-motion'
import { Database, Cpu, ShieldAlert, SlidersHorizontal } from 'lucide-react'
import { Panel, SectionHeader } from '../components/UI'
import { StaggerGroup, StaggerItem } from '../components/Reveal'
import { transition } from '../lib/motion'

const BLOCKS = [
  {
    icon: Database,
    title: 'Data sources (real)',
    accent: '#38bdf8',
    body: (
      <ul className="m-0 pl-[18px] leading-[1.95] text-[#d5e5df] text-[12.5px]">
        <li><b>Sentinel-2 Level-2A</b> (Copernicus / ESA) fetched live from Earth Search STAC (<code>earth-search.aws.element84.com/v1</code>, collection <code>sentinel-2-l2a</code>). Scene ID, capture date, cloud cover, bbox, asset links, and scene-classification stats (vegetation/not-vegetated/water/cloud/shadow/snow/sun angle) are stored.</li>
        <li><b>OpenStreetMap / Nominatim</b> for geocoding and basemap context.</li>
        <li><b>Reference sites</b> from public records — clearly labelled, never used as ground truth.</li>
      </ul>
    ),
  },
  {
    icon: Cpu,
    title: 'Detection model (transparent)',
    accent: '#34d399',
    body: (
      <>
        <p className="m-0 leading-[1.85] text-[#d5e5df] text-[12.5px]">
          <b>ecoeye-illegal-dump-ml-v2</b> uses real Sentinel-2 scene statistics + visual-pixel features. Factors include: vegetation/not-vegetated/water/cloud/shadow/snow percentages, sun elevation, cloud/data-quality penalties, NDVI proxy, greenness, brownness, grayness, brightness, texture, edge density, patchiness, waste-pixel fraction, color ratios/saturation, and cloud cover. A logistic-regression model outputs an AI dumping-likelihood score (screening).
        </p>
        <p className="mt-3 mb-0 leading-[1.85] text-[#fcd9a6] text-[12.5px]">
          This is a <b>screening model</b>, not a legal determination and not ground truth. Ambiguous urban/green/desert/water scenes can be misclassified. Results require field verification.
        </p>
      </>
    ),
  },
  {
    icon: SlidersHorizontal,
    title: 'Environment variables',
    accent: '#a78bfa',
    body: (
      <pre className="mono text-[11px] leading-[1.85] text-[#b7ccc4] whitespace-pre-wrap m-0">{`ECOEYE_DB_URL=sqlite+aiosqlite:///./ecoeye.db
MPC_API_KEY=                # optional (Earth Search used by default)
NASA_EARTHDATA_TOKEN=       # optional
SMTP_HOST / SMTP_PORT / SMTP_USER / SMTP_PASSWORD
SMTP_FROM / ALERT_EMAIL_TO  # optional email alerts
FRONTEND_ORIGIN=http://localhost:5173
VITE_API_BASE=http://localhost:8000   # dev only`}</pre>
    ),
  },
  {
    icon: ShieldAlert,
    title: 'Limitations & honesty',
    accent: '#fb923c',
    body: (
      <ul className="m-0 pl-[18px] leading-[1.95] text-[#d5e5df] text-[12.5px]">
        <li>No result is a confirmed illegal landfill — only potential / requires verification.</li>
        <li>Area values are heuristic estimates, not surveyed measurements.</li>
        <li>Cloud cover and seasonality affect spectral signals.</li>
        <li>“Real-time” means latest available satellite pass — not live video.</li>
        <li>Every detection stores its model version and source observation metadata.</li>
      </ul>
    
    ),
  },
]

export default function SettingsPage() {
  const reduced = useReducedMotion()
  return (
    <div>
      <SectionHeader kicker="Configuration" title="Settings & Transparency" description="How EcoEye works, where its data comes from, and what its results do — and do not — mean." />
      <StaggerGroup className="grid lg:grid-cols-2 gap-4" gap={0.07}>
        {BLOCKS.map((b) => {
          const Icon = b.icon
          return (
            <StaggerItem key={b.title}>
              <motion.div className="panel panel-hover p-5 h-full" whileHover={reduced ? {} : { y: -3 }} transition={transition(0.26)}>
                <div className="flex items-center gap-3 mb-4">
                  <span className="w-9 h-9 rounded-xl flex items-center justify-center" style={{ background: `${b.accent}18`, border: `1px solid ${b.accent}40`, color: b.accent }}>
                    <Icon size={16} />
                  </span>
                  <h3 className="text-[15px] font-semibold m-0">{b.title}</h3>
                </div>
                {b.body}
              </motion.div>
            </StaggerItem>
          )
        })}
      </StaggerGroup>
      <Panel className="p-5 mt-4">
        <div className="text-[11px] text-[var(--faint)] leading-relaxed">
          EcoEye is an environmental screening tool. Always verify findings with field observations and authoritative records before taking action.
        </div>
      </Panel>
    </div>
  )
}
