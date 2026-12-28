import { INDIA, regionOf, type Region } from './store'
import { NALSA } from './data/nalsa'
import type { Hue } from './Cards'

/* A programme budget shared between states. own: someone changed the shares by hand. */
export interface Split { total: number; rows: { code: string; share: number }[]; own?: boolean }
export interface Part { k: string; x: number; why: string; hue: Hue }

/* The rule: three facts, each measured against India, weighed the same. Above 1 is worse than India. */
export const parts = (r: Region): Part[] => [
  { k: 'Cases per lakh women', x: r.rate / INDIA.rate, why: `${r.rate} cases per lakh`, hue: 'blue' },
  { k: 'Cases police did not chargesheet', x: (100 - r.cs) / (100 - INDIA.cs), why: `${(100 - r.cs).toFixed(1)}% not chargesheeted`, hue: 'violet' },
  { k: 'Cases still waiting in court', x: r.pend / INDIA.pend, why: `${r.pend}% waiting in court`, hue: 'red' },
]
export const need = (r: Region) => parts(r).reduce((n, p) => n + p.x, 0) / 3
export const reason = (r: Region) => parts(r).reduce((a, b) => (b.x > a.x ? b : a))
/* Whole percentages that always add up to 100. */
export function byRule(codes: string[]): Split['rows'] {
  const w = codes.map(c => need(regionOf(c))), sum = w.reduce((a, b) => a + b, 0) || 1, raw = w.map(x => (x / sum) * 100), out = raw.map(Math.floor)
  raw.map((x, i) => ({ i, r: x - Math.floor(x) })).sort((a, b) => b.r - a.r).slice(0, 100 - out.reduce((a, b) => a + b, 0)).forEach(x => out[x.i]++)
  return codes.map((code, i) => ({ code, share: out[i] }))
}
export const added = (s: Split) => s.rows.reduce((n, r) => n + r.share, 0)
export const rupees = (n: number) => (n >= 1e7 ? `₹${+(n / 1e7).toFixed(2)} crore` : n >= 1e5 ? `₹${+(n / 1e5).toFixed(2)} lakh` : `₹${Math.round(n).toLocaleString('en-IN')}`)
/* Reads "50 lakh", "1.5 crore", "₹50,00,000". Null when it is not an amount. */
export function amount(t: string): number | null {
  const m = t.trim().toLowerCase().match(/^(?:₹|rs\.?|inr)?\s*([\d,]*\.?\d+)\s*(crores?|cr|lakhs?|lacs?|l|thousand|k)?$/); if (!m) return null
  const n = parseFloat(m[1].replace(/,/g, '')) * (!m[2] ? 1 : m[2].startsWith('cr') ? 1e7 : m[2].startsWith('l') ? 1e5 : 1e3); return n > 0 && n <= 1e12 ? Math.round(n) : null
}
export const splitRows = (s: Split) => s.rows.map(r => { const g = regionOf(r.code), w = reason(g); return { code: r.code, name: g.name, share: r.share, amount: rupees((s.total * r.share) / 100), why: w.why, hue: w.hue } })

/* High deficit: the rate is above India's, and police or courts do worse than India. Low support: fewer compensation claims decided for each 1,000 cases than in India. */
export const claims = (r: Region) => (NALSA[r.code][1] / r.y[2]) * 1000
export const deficit = (r: Region) => r.rate > INDIA.rate && (r.cs < INDIA.cs || r.pend > INDIA.pend)
export const thin = (r: Region) => claims(r) < claims(INDIA)
export const TAGRULE = 'High deficit: more cases per lakh women than India, and fewer chargesheets or more pending trials. Low support: fewer compensation claims decided for each 1,000 cases than India'
