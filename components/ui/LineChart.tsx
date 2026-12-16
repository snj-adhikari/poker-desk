import { ChartTable } from "./ChartTable"
import styles from "./Chart.module.css"

export interface ChartPoint {
  label: string
  value: number
}

interface LineChartProps {
  points: ChartPoint[]
  title: string
  valueLabel: string
}

const W = 640
const H = 240
const PAD = { top: 16, right: 16, bottom: 28, left: 48 }

function scale(points: ChartPoint[]) {
  const values = points.map((p) => p.value)
  const lo = Math.min(0, ...values)
  const hi = Math.max(0, ...values)
  const span = hi - lo || 1
  const x = (i: number) =>
    PAD.left +
    (points.length === 1
      ? (W - PAD.left - PAD.right) / 2
      : (i / (points.length - 1)) * (W - PAD.left - PAD.right))
  const y = (v: number) =>
    PAD.top + (1 - (v - lo) / span) * (H - PAD.top - PAD.bottom)
  return { lo, hi, x, y }
}

export function LineChart({ points, title, valueLabel }: LineChartProps) {
  const { lo, hi, x, y } = scale(points)
  const last = points[points.length - 1]
  const line = points.map((p, i) => `${x(i)},${y(p.value)}`).join(" ")
  const base = y(Math.max(lo, 0))
  const area = `${x(0)},${base} ${line} ${x(points.length - 1)},${base}`
  const summary = `${title}: ${points.length} points, from ${points[0].value} to ${last.value}, low ${lo}, high ${hi}.`

  return (
    <figure className={styles.figure}>
      <svg
        role="img"
        aria-label={summary}
        viewBox={`0 0 ${W} ${H}`}
        className={styles.svg}
      >
        <line
          className={styles.axis}
          x1={PAD.left}
          x2={W - PAD.right}
          y1={y(0)}
          y2={y(0)}
        />
        <text
          className={styles.tick}
          x={PAD.left - 8}
          y={y(hi)}
          textAnchor="end"
          dominantBaseline="middle"
        >
          {hi}
        </text>
        <text
          className={styles.tick}
          x={PAD.left - 8}
          y={y(lo)}
          textAnchor="end"
          dominantBaseline="middle"
        >
          {lo}
        </text>
        <text className={styles.tick} x={PAD.left} y={H - 8} textAnchor="start">
          {points[0].label}
        </text>
        <text
          className={styles.tick}
          x={W - PAD.right}
          y={H - 8}
          textAnchor="end"
        >
          {last.label}
        </text>
        {points.length > 1 && <polygon className={styles.area} points={area} />}
        <polyline className={styles.line} points={line} />
        <circle
          className={styles.dot}
          cx={x(points.length - 1)}
          cy={y(last.value)}
          r={4}
        />
      </svg>
      <ChartTable
        caption={title}
        columns={["Date", valueLabel]}
        rows={points.map((p) => [p.label, p.value])}
      />
    </figure>
  )
}
