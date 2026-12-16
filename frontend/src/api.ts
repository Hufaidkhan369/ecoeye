export const API_BASE = import.meta.env.VITE_API_BASE || ''

async function req<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { 'Content-Type': 'application/json', ...(init?.headers || {}) },
    ...init,
  })
  if (!res.ok) {
    let msg = `Request failed (${res.status})`
    try {
      const j = await res.json()
      const d = j.detail ?? j.message ?? msg
      if (typeof d === 'string') msg = d
      else if (Array.isArray(d)) msg = d.map((x:any)=>x?.msg || x?.message || JSON.stringify(x)).join('; ')
      else if (d && typeof d === 'object') msg = (d.msg || d.message || JSON.stringify(d))
      else msg = String(d)
    } catch {
      /* no structured error */
    }
    throw new Error(msg)
  }
  return res.json()
}

export const api = {
  health: () => req<any>('/api/health'),
  stats: () => req<any>('/api/stats'),
  knownSites: () => req<any>('/api/known-sites'),
  geocode: (q: string) => req<any>(`/api/geocode?q=${encodeURIComponent(q)}`),
  zones: () => req<any>('/api/zones'),
  createZone: (p: any) => req<any>('/api/zones', { method: 'POST', body: JSON.stringify(p) }),
  updateZone: (id: number, p: any) => req<any>(`/api/zones/${id}`, { method: 'PATCH', body: JSON.stringify(p) }),
  deleteZone: (id: number) => req<any>(`/api/zones/${id}`, { method: 'DELETE' }),
  detections: (params: Record<string, string> = {}) => {
    const sp = new URLSearchParams(params)
    return req<any>(`/api/detections?${sp.toString()}`)
  },
  detection: (id: number) => req<any>(`/api/detections/${id}`),
  updateDetection: (id: number, p: any) => req<any>(`/api/detections/${id}`, { method: 'PATCH', body: JSON.stringify(p) }),
  observations: (zoneId?: number) => req<any>(`/api/observations${zoneId ? `?zone_id=${zoneId}` : ''}`),
  alerts: (params: Record<string, string> = {}) => {
    const sp = new URLSearchParams(params)
    return req<any>(`/api/alerts?${sp.toString()}`)
  },
  updateAlert: (id: number, p: any) => req<any>(`/api/alerts/${id}`, { method: 'PATCH', body: JSON.stringify(p) }),
  markAllRead: () => req<any>('/api/alerts/mark-all-read', { method: 'POST' }),
  analyze: (p: any) => req<any>('/api/analyze', { method: 'POST', body: JSON.stringify(p) }),
  compare: (p: any) => req<any>('/api/compare', { method: 'POST', body: JSON.stringify(p) }),
  scanKnown: (payload: any = { limit: 6 }) =>
    req<any>('/api/scan-known', { method: 'POST', body: JSON.stringify(typeof payload === 'number' ? { limit: payload } : payload) }),
  scanGrid: (payload: any = {}) => req<any>('/api/scan-grid', { method: 'POST', body: JSON.stringify(payload) }),
  reports: () => req<any>('/api/reports'),
  createReport: (p: any) => req<any>('/api/reports', { method: 'POST', body: JSON.stringify(p) }),
  updateReport: (id: number, p: any) => req<any>(`/api/reports/${id}`, { method: 'PATCH', body: JSON.stringify(p) }),
}

export function fmtDate(d?: string | null) {
  if (!d) return '—'
  try {
    return new Date(d).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
  } catch {
    return d
  }
}

export function fmtPct(n?: number | null) {
  if (n === null || n === undefined) return '—'
  const v = n > 1 ? n : n * 100
  return `${v.toFixed(1)}%`
}

export function riskColor(risk: string) {
  const r = (risk || '').toLowerCase()
  if (r === 'critical') return '#f43f5e'
  if (r === 'high') return '#fb923c'
  if (r === 'medium') return '#fbbf24'
  if (r === 'low') return '#34d399'
  return '#5eead4'
}

export function riskBadge(risk: string) {
  const r = (risk || '').toLowerCase()
  if (r === 'critical') return 'badge badge-critical'
  if (r === 'high') return 'badge badge-high'
  if (r === 'medium') return 'badge badge-medium'
  return 'badge badge-low'
}

export function severityBadge(s: string) {
  return riskBadge(s)
}
