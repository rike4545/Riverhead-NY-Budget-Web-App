// Tiny dependency-free SVG sparkline. Renders on the server (static export safe). It says in words which way the figures
// went, for a reader who can't see the line; the figures themselves are beside it on every page that draws one.

export default function Sparkline({
  values,
  width = 120,
  height = 30,
  stroke = 'var(--rbl-series-blue)',
  fill = 'rgba(31,95,143,0.12)',
}: {
  values: (number | null)[]
  width?: number
  height?: number
  stroke?: string
  fill?: string
}) {
  const pts = values.map((v, i) => ({ v, i })).filter((p): p is { v: number; i: number } => p.v != null)
  if (pts.length < 2) return <span style={{ color: 'var(--rbl-text-muted)', fontSize: 12 }}>—</span>

  const xs = pts.map((p) => p.i)
  const vs = pts.map((p) => p.v)
  const minX = Math.min(...xs)
  const maxX = Math.max(...xs)
  const minV = Math.min(...vs)
  const maxV = Math.max(...vs)
  const pad = 3
  const sx = (i: number) => pad + ((i - minX) / (maxX - minX || 1)) * (width - 2 * pad)
  const sy = (v: number) => height - pad - ((v - minV) / (maxV - minV || 1)) * (height - 2 * pad)

  const line = pts.map((p, k) => `${k === 0 ? 'M' : 'L'} ${sx(p.i).toFixed(1)} ${sy(p.v).toFixed(1)}`).join(' ')
  const area = `${line} L ${sx(maxX).toFixed(1)} ${height - pad} L ${sx(minX).toFixed(1)} ${height - pad} Z`
  const last = pts[pts.length - 1]
  const rising = last.v >= pts[0].v
  const change = pts[0].v ? Math.round(((last.v - pts[0].v) / Math.abs(pts[0].v)) * 100) : null
  const says = last.v === pts[0].v ? 'no change' : change === null ? (rising ? 'up from zero' : 'down from zero') : change === 0 ? 'about the same' : `${change > 0 ? 'up' : 'down'} ${Math.abs(change).toLocaleString('en-US')}%`

  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} role="img" aria-label={`Trend from the first year shown to the last: ${says}`} style={{ display: 'block' }}>
      <path d={area} style={{ fill }} stroke="none" />
      <path d={line} fill="none" style={{ stroke }} strokeWidth={1.6} strokeLinejoin="round" strokeLinecap="round" />
      <circle cx={sx(last.i)} cy={sy(last.v)} r={2.6} style={{ fill: rising ? 'var(--rbl-danger)' : 'var(--rbl-success)' }} />
    </svg>
  )
}
