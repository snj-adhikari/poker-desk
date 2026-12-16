import { ChartTable } from "./ChartTable"
import styles from "./Chart.module.css"

export interface Bar {
  label: string
  value: number
}

interface BarChartProps {
  bars: Bar[]
  title: string
  valueLabel: string
  unit?: string
  max?: number
}

const W = 640
const H = 240
const PAD = { top: 20, right: 16, bottom: 28, left: 16 }

export function BarChart({
  bars,
  title,
  valueLabel,
  unit = "",
  max,
}: BarChartProps) {
  const top = max ?? Math.max(1, ...bars.map((b) => b.value))
  const inner = W - PAD.left - PAD.right
  const slot = inner / bars.length
  const barW = Math.min(48, slot * 0.6)
  const plotH = H - PAD.top - PAD.bottom
  const summary = `${title}: ${bars.map((b) => `${b.label} ${b.value}${unit}`).join(", ")}.`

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
          y1={H - PAD.bottom}
          y2={H - PAD.bottom}
        />
        {bars.map((b, i) => {
          const h = (b.value / top) * plotH
          const cx = PAD.left + slot * i + slot / 2
          return (
            <g key={b.label}>
              <rect
                className={styles.bar}
                x={cx - barW / 2}
                y={H - PAD.bottom - h}
                width={barW}
                height={h}
                rx={4}
              />
              <text
                className={styles.tick}
                x={cx}
                y={H - PAD.bottom - h - 6}
                textAnchor="middle"
              >
                {b.value}
                {unit}
              </text>
              <text
                className={styles.tick}
                x={cx}
                y={H - 8}
                textAnchor="middle"
              >
                {b.label}
              </text>
            </g>
          )
        })}
      </svg>
      <ChartTable
        caption={title}
        columns={["Group", valueLabel]}
        rows={bars.map((b) => [b.label, `${b.value}${unit}`])}
      />
    </figure>
  )
}
