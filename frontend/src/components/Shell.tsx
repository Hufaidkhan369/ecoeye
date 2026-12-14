import { useEffect, useState, type ReactNode } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { Link, NavLink, useLocation } from 'react-router-dom'
import {
  Radar,
  LayoutDashboard,
  Map as MapIcon,
  GitCompareArrows,
  Bell,
  MapPinned,
  FileText,
  Users,
  Settings as SettingsIcon,
  Menu,
  X,
  PanelLeftClose,
  PanelLeftOpen,
  ExternalLink,
  Satellite,
} from 'lucide-react'
import { api } from '../api'
import { EASE, transition } from '../lib/motion'

const nav = [
  { to: '/dashboard', label: 'Command Center', icon: LayoutDashboard },
  { to: '/map', label: 'Satellite Explorer', icon: MapIcon },
  { to: '/compare', label: 'Change Lab', icon: GitCompareArrows },
  { to: '/alerts', label: 'Alert Center', icon: Bell },
  { to: '/zones', label: 'Monitoring Zones', icon: MapPinned },
  { to: '/reports', label: 'Investigation Reports', icon: FileText },
  { to: '/community', label: 'Community', icon: Users },
  { to: '/settings', label: 'Settings', icon: SettingsIcon },
]

function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <Link to="/" className="flex items-center gap-3 no-underline text-[inherit] group">
      <motion.div
        className="relative w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
        style={{
          background: 'linear-gradient(140deg,#0f766e,#14b8a6 52%,#34d399)',
          boxShadow: '0 8px 24px -10px rgba(52,211,153,.75)',
        }}
        whileHover={{ rotate: -8, scale: 1.05 }}
        transition={transition(0.3)}
      >
        <Radar size={20} color="#04251c" />
        <motion.span
          className="absolute inset-0 rounded-xl border border-[rgba(255,255,255,.35)]"
          animate={{ opacity: [0.15, 0.5, 0.15], scale: [1, 1.08, 1] }}
          transition={{ duration: 3.2, repeat: Infinity, ease: 'easeInOut' }}
        />
      </motion.div>
      {!compact && (
        <div className="min-w-0">
          <div className="font-display font-semibold text-[17px] leading-none tracking-tight">EcoEye</div>
          <div className="mono text-[8.5px] tracking-[0.17em] text-[var(--faint)] mt-1.5 truncate">
            SATELLITE INTELLIGENCE
          </div>
        </div>
      )}
    </Link>
  )
}

function NavItems({
  collapsed,
  unread,
  onNavigate,
}: {
  collapsed: boolean
  unread: number
  onNavigate?: () => void
}) {
  return (
    <nav className="flex flex-col gap-1.5">
      {nav.map((n) => {
        const Icon = n.icon
        return (
          <NavLink
            key={n.to}
            to={n.to}
            onClick={onNavigate}
            className={({ isActive }) =>
              `relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] no-underline transition-colors duration-200 ${
                isActive ? 'text-[#eafff9]' : 'text-[var(--muted)] hover:text-[var(--text)]'
              }`
            }
          >
            {({ isActive }) => (
              <>
                {isActive && (
                  <motion.span
                    layoutId="nav-active-indicator"
                    className="absolute inset-0 rounded-xl border border-[rgba(94,234,212,.26)] bg-[rgba(52,211,153,.10)]"
                    transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                  />
                )}
                <motion.span
                  className="relative z-10 flex items-center justify-center w-5"
                  whileHover={{ rotate: isActive ? -8 : 4, scale: 1.14 }}
                  transition={transition(0.22)}
                >
                  <Icon size={17} strokeWidth={isActive ? 2.1 : 1.8} />
                </motion.span>
                <AnimatePresence initial={false}>
                  {!collapsed && (
                    <motion.span
                      className="relative z-10 flex-1 whitespace-nowrap overflow-hidden"
                      initial={{ opacity: 0, width: 0 }}
                      animate={{ opacity: 1, width: 'auto' }}
                      exit={{ opacity: 0, width: 0 }}
                      transition={transition(0.24)}
                    >
                      {n.label}
                    </motion.span>
                  )}
                </AnimatePresence>
                {n.to === '/alerts' && unread > 0 && (
                  <motion.span
                    className="relative z-10 mono text-[9px] font-semibold px-1.5 py-0.5 rounded-full bg-[var(--critical)] text-white"
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ type: 'spring', stiffness: 500, damping: 24 }}
                  >
                    {unread}
                  </motion.span>
                )}
              </>
            )}
          </NavLink>
        )
      })}
    </nav>
  )
}

export default function Shell({ children }: { children: ReactNode }) {
  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [unread, setUnread] = useState(0)
  const loc = useLocation()
  const reduced = useReducedMotion()

  useEffect(() => {
    setMobileOpen(false)
    api
      .alerts({ unread: 'true' })
      .then((d) => setUnread((d.alerts || []).length))
      .catch(() => {})
  }, [loc.pathname])

  const current = nav.find((n) => loc.pathname.startsWith(n.to))
  const title = current?.label ?? (loc.pathname.startsWith('/investigation') ? 'Investigation' : 'EcoEye')

  return (
    <div className="min-h-screen flex">
      {/* Desktop sidebar */}
      <motion.aside
        className="hidden lg:flex flex-col sticky top-0 h-screen shrink-0 border-r border-[var(--line)] bg-[rgba(7,12,17,.82)] backdrop-blur-xl z-30"
        animate={{ width: collapsed ? 82 : 244 }}
        initial={false}
        transition={{ duration: reduced ? 0 : 0.3, ease: EASE }}
      >
        <div className={`flex items-center ${collapsed ? 'justify-center' : 'justify-between'} px-4 py-5`}>
          <Logo compact={collapsed} />
          {!collapsed && (
            <motion.button
              className="icon-btn !w-7 !h-7"
              onClick={() => setCollapsed(true)}
              title="Collapse sidebar"
              whileHover={{ rotate: -90 }}
              transition={transition(0.25)}
            >
              <PanelLeftClose size={14} />
            </motion.button>
          )}
        </div>
        {collapsed && (
          <button className="icon-btn mx-auto mb-3" onClick={() => setCollapsed(false)} title="Expand sidebar">
            <PanelLeftOpen size={15} />
          </button>
        )}
        {!collapsed && <div className="mono text-[9px] tracking-[0.18em] text-[var(--faint)] px-5 mt-3 mb-2">PLATFORM</div>}
        <div className="px-3">
          <NavItems collapsed={collapsed} unread={unread} />
        </div>
        <div className="mt-auto p-4 border-t border-[var(--line)]">
          {!collapsed ? (
            <>
              <div className="flex items-center gap-2 text-[11.5px] text-[var(--muted)]">
                <span className="pulse-dot" /> Live monitoring active
              </div>
              <p className="text-[10px] leading-relaxed text-[var(--faint)] mt-2.5 mb-0">
                Real Sentinel-2 L2A via Earth Search STAC. Screening results require field verification.
              </p>
            </>
          ) : (
            <div className="flex justify-center">
              <span className="pulse-dot" />
            </div>
          )}
        </div>
      </motion.aside>

      {/* Mobile drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div
              className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40 lg:hidden"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileOpen(false)}
            />
            <motion.aside
              className="fixed top-0 left-0 bottom-0 w-[270px] z-50 p-4 border-r border-[var(--line)] bg-[#080e14] lg:hidden flex flex-col"
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ duration: reduced ? 0 : 0.32, ease: EASE }}
            >
              <div className="flex items-center justify-between mb-6">
                <Logo />
                <button className="icon-btn" onClick={() => setMobileOpen(false)} aria-label="Close menu">
                  <X size={16} />
                </button>
              </div>
              <NavItems collapsed={false} unread={unread} onNavigate={() => setMobileOpen(false)} />
              <div className="mt-auto text-[10px] text-[var(--faint)] leading-relaxed border-t border-[var(--line)] pt-4">
                Real satellite data. Potential detections only.
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      <div className="flex-1 min-w-0">
        <header className="sticky top-0 z-20 h-[66px] flex items-center justify-between gap-4 px-4 sm:px-6 lg:px-8 border-b border-[var(--line)] bg-[rgba(7,12,17,.76)] backdrop-blur-xl">
          <div className="flex items-center gap-3 min-w-0">
            <button className="icon-btn lg:hidden" onClick={() => setMobileOpen(true)} aria-label="Open menu">
              <Menu size={17} />
            </button>
            <div className="min-w-0">
              <motion.div
                key={title}
                initial={reduced ? false : { opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={transition(0.28)}
                className="font-display font-semibold text-[14px] truncate"
              >
                {title}
              </motion.div>
              <div className="text-[10.5px] text-[var(--muted)] truncate">Geospatial analysis workspace</div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="hidden md:inline-flex badge badge-info"><Satellite size={12} /> Sentinel-2 L2A</span>
            <Link to="/map" className="btn btn-sm hidden sm:inline-flex">
              <ExternalLink size={13} /> Open Map
            </Link>
          </div>
        </header>
        {children}
      </div>
    </div>
  )
}
