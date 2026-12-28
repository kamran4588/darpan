export function Spark({ y, w = 66, h = 26, title }: { y: number[]; w?: number; h?: number; title?: string }) {
  const lo = Math.min(...y), hi = Math.max(...y), s = hi - lo || 1, p = y.map((v, i) => [3 + (i * (w - 8)) / (y.length - 1), h - 5 - ((v - lo) / s) * (h - 10)])
  return <svg className="spark" width={w} height={h} role="img" aria-label={title || y.join(', ')}><polyline points={p.map(q => q.join()).join(' ')} /><circle cx={p.at(-1)![0]} cy={p.at(-1)![1]} r="2.75" /></svg>
}
export const Micro = ({ v, on = 0, w = 66, h = 26, title }: { v: number[]; on?: number; w?: number; h?: number; title: string }) => { const m = Math.max(...v, 0.001), b = (w - (v.length - 1) * 4) / v.length; return <svg className="micro" width={w} height={h} role="img" aria-label={title}>{v.map((x, i) => { const t = Math.max((x / m) * h, 2.5); return <rect key={i} x={i * (b + 4)} y={h - t} width={b} height={t} rx={Math.min(b / 2, 2.5)} className={i === on ? 'on' : ''} /> })}</svg> }
