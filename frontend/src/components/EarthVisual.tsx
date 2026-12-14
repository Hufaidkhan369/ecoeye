import { useState } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { Satellite } from 'lucide-react'
import { EASE } from '../lib/motion'

const EARTH_IMAGE =
  'https://eoimages.gsfc.nasa.gov/images/imagerecords/57000/57752/land_ocean_ice_2048.jpg'

const FALLBACK_SITES = [
  { id: 1, name: 'Ghazipur, Delhi', lat: 28.6245, lon: 77.3278, country: 'India' },
  { id: 2, name: 'Bhalswa, Delhi', lat: 28.7394, lon: 77.1577, country: 'India' },
  { id: 3, name: 'Deonar, Mumbai', lat: 19.0711, lon: 72.9253, country: 'India' },
  { id: 4, name: 'Olusosun, Lagos', lat: 6.5938, lon: 3.3815, country: 'Nigeria' },
]

export default function EarthVisual({ sites }: { sites: any[] }) {
  const reduced = useReducedMotion()
  const [imageFailed, setImageFailed] = useState(false)
  const points = (sites.length ? sites : FALLBACK_SITES).slice(0, 12)

  return (
    <div className="relative w-full aspect-[2/1] overflow-hidden rounded-2xl border border-[var(--line-strong)] bg-[#04090d]">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_65%_35%,rgba(56,189,248,.16),transparent_55%),radial-gradient(circle_at_20%_75%,rgba(52,211,153,.12),transparent_55%)]" />

      {imageFailed ? (
        <div className="absolute inset-0">
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_45%,#123341_0%,#0a1a24_44%,#04090d_78%)]" />
          <div className="absolute inset-0 opacity-[0.35] bg-[linear-gradient(180deg,rgba(94,234,212,.12),transparent_45%),linear-gradient(90deg,rgba(56,189,248,.1),transparent_60%)]" />
          {[28, 44, 60].map((s) => (
            <motion.div
              key={s}
              className="absolute left-1/2 top-1/2 rounded-full border border-[rgba(94,234,212,.16)]"
              style={{ width: `${s}%`, height: `${s * 2}%`, translateX: '-50%', translateY: '-50%' }}
              initial={reduced ? false : { opacity: 0, scale: 0.85 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: reduced ? 0 : 1.8, delay: 0.2 + s / 100, ease: EASE }}
            />
          ))}
        </div>
      ) : (
        <motion.img
          src={EARTH_IMAGE}
          alt="NASA Blue Marble satellite view of Earth"
          className="absolute inset-0 w-full h-full object-fill opacity-[0.86]"
          initial={reduced ? false : { scale: 1.14, opacity: 0 }}
          animate={{ scale: 1, opacity: 0.86 }}
          transition={{ duration: reduced ? 0 : 2.4, ease: EASE }}
          onError={() => setImageFailed(true)}
        />
      )}
      <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(4,9,13,.22),rgba(4,9,13,.42),rgba(4,9,13,.82))]" />

      {/* Geographic graticule */}
      <svg className="absolute inset-0 w-full h-full opacity-[0.22]" viewBox="0 0 360 180" preserveAspectRatio="none">
        {[30, 60, 90, 120, 150].map((y) => (
          <line key={`h${y}`} x1="0" y1={y} x2="360" y2={y} stroke="#7dd3fc" strokeWidth="0.25" strokeDasharray="2 3" />
        ))}
        {[45, 90, 135, 180, 225, 270, 315].map((x) => (
          <line key={`v${x}`} x1={x} y1="0" x2={x} y2="180" stroke="#7dd3fc" strokeWidth="0.25" strokeDasharray="2 3" />
        ))}
      </svg>

      {/* Real known-site reference markers (equirectangular projection) */}
      <svg className="absolute inset-0 w-full h-full" viewBox="0 0 360 180" preserveAspectRatio="none">
        {points.map((s, i) => {
          const x = ((s.lon ?? 0) + 180) % 360
          const y = 90 - (s.lat ?? 0)
          return (
            <g key={s.id ?? i}>
              <motion.circle
                cx={x}
                cy={y}
                r="6"
                fill="none"
                stroke="#5eead4"
                strokeWidth="0.45"
                strokeDasharray="1.5 1.5"
                initial={{ opacity: 0, scale: 0.2 }}
                animate={{ opacity: [0, 0.7, 0.35], scale: [0.2, 1.25, 1] }}
                transition={{ duration: reduced ? 0 : 2.6, delay: 1 + i * 0.12, ease: EASE }}
                style={{ transformOrigin: `${x}px ${y}px` }}
              />
              <motion.circle
                cx={x}
                cy={y}
                r="1.2"
                fill="#5eead4"
                initial={{ opacity: 0 }}
                animate={{ opacity: [0, 1, 0.7], r: [0.4, 1.8, 1.2] }}
                transition={{ duration: reduced ? 0 : 1.4, delay: 1 + i * 0.12 }}
              />
            </g>
          )
        })}
      </svg>

      {!reduced && <div className="scan-line" />}

      <div className="absolute top-3 left-3 sm:top-4 sm:left-4 flex items-center gap-2 badge badge-info backdrop-blur-md">
        <span className="pulse-dot !w-1.5 !h-1.5" /> SENTINEL-2 REFERENCE VIEW
      </div>
      <div className="absolute top-3 right-3 sm:top-4 sm:right-4 hidden sm:flex items-center gap-1.5 badge badge-neutral backdrop-blur-md">
        <Satellite size={11} /> {imageFailed ? 'Schematic projection' : 'NASA Blue Marble'} · reference sites
      </div>
      <div className="absolute bottom-3 left-3 right-3 sm:bottom-4 sm:left-4 sm:right-4 flex items-end justify-between gap-3">
        <div className="text-[10px] text-[rgba(232,243,239,.72)] leading-relaxed max-w-[260px]">
          Glowing markers are <b className="text-[var(--accent-2)]">publicly documented reference sites</b>, not confirmed detections.
        </div>
        <div className="mono text-[9px] tracking-[0.14em] text-[rgba(232,243,239,.5)] text-right shrink-0">
          {points.length} SITES · EQUIRECTANGULAR
        </div>
      </div>
    </div>
  )
}
