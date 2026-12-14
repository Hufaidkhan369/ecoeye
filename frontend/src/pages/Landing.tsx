import { useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import {
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
} from 'framer-motion'
import {
  Radar,
  ArrowRight,
  Satellite,
  Globe2,
  Activity,
  ScanEye,
  MapPin,
  ChevronRight,
  BellRing,
} from 'lucide-react'
import { api } from '../api'
import EarthVisual from '../components/EarthVisual'
import { Reveal, StaggerGroup, StaggerItem, StaggerText } from '../components/Reveal'
import { transition } from '../lib/motion'
import { useState } from 'react'

const FEATURES = [
  {
    icon: Satellite,
    title: 'Real satellite imagery',
    body: 'Live Sentinel-2 L2A scenes from Copernicus / ESA via Earth Search STAC — with scene ID, date, cloud cover and resolution preserved.',
    accent: '#38bdf8',
  },
  {
    icon: ScanEye,
    title: 'Transparent spectral screening',
    body: 'Pixel-level proxies for vegetation, bare soil, brightness and texture. Confidence and model version shown on every result.',
    accent: '#34d399',
  },
  {
    icon: Activity,
    title: 'Change detection lab',
    body: 'Compare two real observations of the same location to estimate surface change, expansion and disturbance over time.',
    accent: '#a78bfa',
  },
  {
    icon: BellRing,
    title: 'Evidence-led alerts',
    body: 'Risk-ranked alerts with coordinates, source imagery and recommended verification steps — never presented as ground truth.',
    accent: '#fb923c',
  },
]

const STEPS = [
  { n: '01', title: 'Select an area', body: 'Search any place on Earth, pick a documented reference site, or create a monitoring zone.' },
  { n: '02', title: 'Fetch real imagery', body: 'EcoEye queries the public Earth Search STAC catalogue for the nearest usable Sentinel-2 pass.' },
  { n: '03', title: 'Screen & compare', body: 'The baseline spectral model analyses real pixels; the change lab compares two dates.' },
  { n: '04', title: 'Investigate & act', body: 'Every result becomes an evidence-backed report for field verification and response.' },
]

export default function Landing() {
  const [stats, setStats] = useState<any>(null)
  const [sites, setSites] = useState<any[]>([])
  const [menu, setMenu] = useState(false)
  const reduced = useReducedMotion()
  const heroRef = useRef<HTMLDivElement>(null)
  const { scrollYProgress } = useScroll({ target: heroRef, offset: ['start start', 'end start'] })
  const visualY = useTransform(scrollYProgress, [0, 1], [0, reduced ? 0 : 46])

  useEffect(() => {
    api.stats().then(setStats).catch(() => {})
    api.knownSites().then((d) => setSites((d.sites || []).slice(0, 6))).catch(() => {})
  }, [])

  const totals = stats?.totals ?? {}

  return (
    <div className="min-h-screen overflow-hidden">
      {/* Navigation */}
      <header className="sticky top-0 z-40 border-b border-[var(--line)] bg-[rgba(6,10,15,.76)] backdrop-blur-xl">
        <div className="max-w-[1280px] mx-auto px-5 sm:px-8 h-[72px] flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-3 no-underline text-[inherit]">
            <motion.div
              className="w-10 h-10 rounded-xl flex items-center justify-center"
              style={{ background: 'linear-gradient(140deg,#0f766e,#14b8a6 52%,#34d399)' }}
              whileHover={{ rotate: -8, scale: 1.06 }}
              transition={transition(0.3)}
            >
              <Radar size={20} color="#04251c" />
            </motion.div>
            <div>
              <div className="font-display font-semibold text-[18px] leading-none tracking-tight">EcoEye</div>
              <div className="mono text-[8.5px] tracking-[0.17em] text-[var(--faint)] mt-1.5">EARTH INTELLIGENCE</div>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-1">
            <a className="btn btn-ghost btn-sm" href="#platform">Platform</a>
            <a className="btn btn-ghost btn-sm" href="#pipeline">Pipeline</a>
            <a className="btn btn-ghost btn-sm" href="#coverage">Coverage</a>
          </nav>

          <div className="flex items-center gap-2">
            <Link className="btn btn-sm hidden sm:inline-flex" to="/map">Explore map</Link>
            <Link className="btn btn-primary btn-sm" to="/dashboard">
              Open platform <ArrowRight size={14} />
            </Link>
            <button className="icon-btn md:hidden" onClick={() => setMenu((m) => !m)} aria-label="Menu">
              {menu ? <span className="text-[16px]">×</span> : <span className="text-[16px]">☰</span>}
            </button>
          </div>
        </div>
        {menu && (
          <motion.nav
            className="md:hidden px-5 pb-4 flex flex-col gap-1"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
          >
            <a className="btn btn-ghost btn-sm justify-start" href="#platform" onClick={() => setMenu(false)}>Platform</a>
            <a className="btn btn-ghost btn-sm justify-start" href="#pipeline" onClick={() => setMenu(false)}>Pipeline</a>
            <a className="btn btn-ghost btn-sm justify-start" href="#coverage" onClick={() => setMenu(false)}>Coverage</a>
          </motion.nav>
        )}
      </header>

      {/* Hero */}
      <section ref={heroRef} className="relative max-w-[1280px] mx-auto px-5 sm:px-8 pt-16 md:pt-24 pb-10">
        <div className="grid lg:grid-cols-[1.02fr_1fr] gap-10 lg:gap-14 items-center">
          <div>
            <motion.div
              className="flex items-center gap-2"
              initial={reduced ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={transition(0.5)}
            >
              <span className="pulse-dot" />
              <span className="kicker">Real-time environmental intelligence</span>
            </motion.div>

            <h1 className="mt-6 mb-0 font-display text-[46px] sm:text-[60px] lg:text-[68px] leading-[0.98] font-semibold">
              <StaggerText text="See what the" delay={0.18} />
              <br />
              <span className="bg-gradient-to-r from-[var(--accent-2)] via-[#7dd3fc] to-[var(--accent)] bg-clip-text text-transparent">
                <StaggerText text="planet hides." delay={0.42} />
              </span>
            </h1>

            <motion.p
              className="text-[15px] sm:text-[17px] leading-[1.8] text-[#adc3bc] mt-6 mb-0 max-w-[620px]"
              initial={reduced ? false : { opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={transition(0.55, 0.72)}
            >
              EcoEye turns real Sentinel-2 satellite observations into transparent screening for potential dumping sites —
              tracking change, prioritising alerts, and preserving the evidence behind every result.
            </motion.p>

            <motion.div
              className="flex flex-wrap gap-3 mt-8"
              initial={reduced ? false : { opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={transition(0.5, 0.9)}
            >
              <Link className="btn btn-primary !px-6 !py-3" to="/dashboard">
                Launch command center <ArrowRight size={16} />
              </Link>
              <Link className="btn !px-6 !py-3" to="/map">
                <Globe2 size={16} /> Explore live map
              </Link>
            </motion.div>

            <motion.div
              className="grid grid-cols-3 gap-4 sm:gap-7 mt-10 pt-7 border-t border-[var(--line)]"
              initial={reduced ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={transition(0.6, 1.1)}
            >
              {[
                ['Real data', 'Sentinel-2 L2A · ESA'],
                ['Global reach', 'Any coordinates'],
                ['Transparent', 'Confidence + limits'],
              ].map(([a, b]) => (
                <div key={a}>
                  <div className="text-[12.5px] font-semibold">{a}</div>
                  <div className="text-[10.5px] text-[var(--muted)] mt-1.5 mono leading-relaxed">{b}</div>
                </div>
              ))}
            </motion.div>
          </div>

          <motion.div style={{ y: visualY }} className="relative">
            <motion.div
              className="absolute -inset-6 rounded-[36px] blur-3xl opacity-40"
              style={{ background: 'radial-gradient(circle at 60% 40%,rgba(56,189,248,.22),rgba(52,211,153,.14) 45%,transparent 72%)' }}
              animate={reduced ? {} : { opacity: [0.3, 0.5, 0.3] }}
              transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}
            />
            <div className="relative">
              <EarthVisual sites={sites} />
              <motion.div
                className="absolute -bottom-5 left-4 right-4 sm:left-8 sm:right-8 grid grid-cols-3 gap-2 sm:gap-3"
                initial={reduced ? false : { opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={transition(0.6, 1.3)}
              >
                {[
                  ['OBSERVATIONS', totals.satellite_observations ?? '—'],
                  ['POTENTIAL SITES', totals.detections ?? '—'],
                  ['HIGH PRIORITY', totals.high_priority ?? '—'],
                ].map(([label, value]) => (
                  <div key={label} className="panel px-3 sm:px-4 py-3 backdrop-blur-xl">
                    <div className="font-display text-[19px] sm:text-[23px] font-semibold leading-none">{value}</div>
                    <div className="mono text-[8px] tracking-[0.12em] text-[var(--muted)] mt-2 truncate">{label}</div>
                  </div>
                ))}
              </motion.div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Feature grid */}
      <section id="platform" className="max-w-[1280px] mx-auto px-5 sm:px-8 pt-20 md:pt-28">
        <Reveal>
          <div className="kicker mb-3">The platform</div>
          <h2 className="text-[30px] sm:text-[38px] font-semibold m-0 max-w-[720px]">
            Intelligence built on open, verifiable data.
          </h2>
          <p className="text-[13.5px] text-[var(--muted)] mt-3 max-w-[720px] leading-relaxed">
            No fabricated imagery. No hidden confidence. Every observation links back to a real satellite scene.
          </p>
        </Reveal>

        <StaggerGroup className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-9">
          {FEATURES.map((f) => {
            const Icon = f.icon
            return (
              <StaggerItem key={f.title}>
                <div className="panel panel-hover h-full p-5 group">
                  <motion.div
                    className="w-11 h-11 rounded-xl flex items-center justify-center mb-5"
                    style={{ background: `${f.accent}18`, border: `1px solid ${f.accent}40`, color: f.accent }}
                    whileHover={{ rotate: -10, scale: 1.08 }}
                    transition={transition(0.28)}
                  >
                    <Icon size={19} />
                  </motion.div>
                  <h3 className="text-[15px] font-semibold m-0 mb-2.5">{f.title}</h3>
                  <p className="text-[12px] leading-[1.8] text-[var(--muted)] m-0">{f.body}</p>
                </div>
              </StaggerItem>
            )
          })}
        </StaggerGroup>
      </section>

      {/* Pipeline */}
      <section id="pipeline" className="max-w-[1280px] mx-auto px-5 sm:px-8 pt-20 md:pt-28">
        <Reveal>
          <div className="kicker mb-3">From orbit to action</div>
          <h2 className="text-[30px] sm:text-[38px] font-semibold m-0">A transparent pipeline.</h2>
        </Reveal>
        <StaggerGroup className="grid sm:grid-cols-2 lg:grid-cols-4 gap-px mt-8 panel !p-0" gap={0.08}>
          {STEPS.map((s, i) => (
            <StaggerItem key={s.n} className="h-full">
              <div className="relative h-full p-6 lg:p-7 bg-[rgba(8,14,20,.72)]">
                <div className="mono text-[12px] text-[var(--accent-2)] mb-6">{s.n}</div>
                <div className="w-8 h-px bg-[var(--accent-2)] opacity-60 mb-5" />
                <h3 className="text-[16px] font-semibold m-0 mb-2.5">{s.title}</h3>
                <p className="text-[12px] leading-[1.8] text-[var(--muted)] m-0">{s.body}</p>
                {i < STEPS.length - 1 && (
                  <ChevronRight className="absolute right-3 top-1/2 -translate-y-1/2 hidden lg:block text-[var(--faint)]" size={17} />
                )}
              </div>
            </StaggerItem>
          ))}
        </StaggerGroup>
      </section>

      {/* Coverage */}
      <section id="coverage" className="max-w-[1280px] mx-auto px-5 sm:px-8 pt-20 md:pt-28 pb-10">
        <Reveal>
          <div className="flex flex-wrap items-end justify-between gap-4 mb-7">
            <div>
              <div className="kicker mb-3">Live coverage</div>
              <h2 className="text-[30px] sm:text-[38px] font-semibold m-0">Documented reference sites.</h2>
              <p className="text-[12.5px] text-[var(--muted)] mt-3 m-0 max-w-[640px]">
                Publicly recorded locations used as monitoring seeds. Satellite scenes are fetched live when you run an analysis.
              </p>
            </div>
            <Link to="/map" className="btn btn-sm">See them on the map <ChevronRight size={14} /></Link>
          </div>
        </Reveal>

        <StaggerGroup className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {(sites.length ? sites : [
            { id: 1, name: 'Ghazipur Landfill', region: 'Delhi', country: 'India', lat: 28.6245, lon: 77.3278 },
            { id: 2, name: 'Deonar Dumping Ground', region: 'Mumbai', country: 'India', lat: 19.0711, lon: 72.9253 },
            { id: 3, name: 'Olusosun Dumpsite', region: 'Lagos', country: 'Nigeria', lat: 6.5938, lon: 3.3815 },
          ]).map((s: any) => (
            <StaggerItem key={s.id}>
              <motion.div className="panel panel-hover p-5 flex gap-4 items-start" whileHover={{ y: -3 }}>
                <div className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 bg-[rgba(251,146,60,.12)] text-[#fdba74] border border-[rgba(251,146,60,.25)]">
                  <MapPin size={16} />
                </div>
                <div className="min-w-0">
                  <div className="font-semibold text-[14px] truncate">{s.name}</div>
                  <div className="text-[11.5px] text-[var(--muted)] mt-1">{s.region}, {s.country}</div>
                  <div className="mono text-[10px] text-[var(--faint)] mt-2">{Number(s.lat).toFixed(4)}, {Number(s.lon).toFixed(4)}</div>
                </div>
                <span className="badge badge-medium ml-auto shrink-0">reference</span>
              </motion.div>
            </StaggerItem>
          ))}
        </StaggerGroup>
      </section>

      {/* Closing CTA */}
      <section className="max-w-[1280px] mx-auto px-5 sm:px-8 pt-16 pb-24">
        <Reveal>
          <div className="relative panel !p-8 sm:!p-12 overflow-hidden">
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_80%_20%,rgba(52,211,153,.14),transparent_50%),radial-gradient(circle_at_15%_90%,rgba(56,189,248,.12),transparent_50%)]" />
            <div className="grid-lines absolute inset-0 opacity-30" />
            <div className="relative flex flex-wrap items-center justify-between gap-6">
              <div>
                <div className="kicker mb-3">Ready when you are</div>
                <h2 className="text-[28px] sm:text-[38px] font-semibold m-0 max-w-[620px]">
                  Turn a satellite pass into an investigation.
                </h2>
              </div>
              <Link to="/dashboard" className="btn btn-primary !px-6 !py-3">
                Enter command center <ArrowRight size={16} />
              </Link>
            </div>
          </div>
        </Reveal>
      </section>

      <footer className="border-t border-[var(--line)] px-5 sm:px-8 py-8">
        <div className="max-w-[1280px] mx-auto flex flex-wrap items-center justify-between gap-4 text-[11px] text-[var(--muted)]">
          <div className="flex items-center gap-2">
            <Radar size={15} className="text-[var(--accent)]" />
            <span className="font-semibold text-[var(--text)]">EcoEye</span>
            <span>· Built for environmental accountability</span>
          </div>
          <div className="mono text-[10px]">Copernicus Sentinel-2 · Earth Search STAC · OpenStreetMap</div>
        </div>
      </footer>
    </div>
  )
}
