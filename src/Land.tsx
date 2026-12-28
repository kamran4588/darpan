import { INDIA_PATHS } from './store'

type Box = { x: number; y: number; w: number; h: number }
const boxOf = (d: string): Box => { const n = [...d.matchAll(/(-?[\d.]+),(-?[\d.]+)/g)].map(m => [+m[1], +m[2]]), xs = n.map(p => p[0]), ys = n.map(p => p[1]), x = Math.min(...xs), y = Math.min(...ys); return { x, y, w: Math.max(...xs) - x || 1, h: Math.max(...ys) - y || 1 } }
const MAIN = Object.fromEntries(Object.entries(INDIA_PATHS).map(([c, d]) => [c, boxOf(d.split('Z')[0])]))
/* A state's own outline, drawn small. */
export const Outline = ({ code }: { code: string }) => { const b = MAIN[code], p = Math.max(b.w, b.h) * 0.04; return <svg width="20" height="20" viewBox={`${b.x - p} ${b.y - p} ${b.w + 2 * p} ${b.h + 2 * p}`}><path d={INDIA_PATHS[code].split('Z')[0] + 'Z'} /></svg> }
