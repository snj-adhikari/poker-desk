import { BarChart } from "@/components/ui/BarChart"
import { Button } from "@/components/ui/Button"
import { Card } from "@/components/ui/Card"
import { LineChart, type ChartPoint } from "@/components/ui/LineChart"
import type { MonthResult } from "@/lib/profile/series"
import styles from "../me.module.css"

interface ChartsSectionProps {
  net: ChartPoint[]
  months: MonthResult[]
  distribution: { value: string; count: number }[]
}

export function ChartsSection({
  net,
  months,
  distribution,
}: ChartsSectionProps) {
  if (net.length === 0 && distribution.length === 0)
    return (
      <Card title="Charts" headingId="charts-heading">
        <div className={styles.empty}>
          <p>
            No data to chart yet. Play a few rounds and your trends show up
            here.
          </p>
          <Button href="/create-table">Start a table</Button>
        </div>
      </Card>
    )

  return (
    <>
      {net.length > 0 && (
        <Card title="Lifetime net over time" headingId="net-heading">
          <LineChart
            points={net}
            title="Lifetime net chips"
            valueLabel="Net chips"
          />
        </Card>
      )}
      {months.length > 0 && (
        <Card title="Win rate by month" headingId="months-heading">
          <BarChart
            bars={months.map((m) => ({ label: m.label, value: m.rate }))}
            title="Win rate by month"
            valueLabel="Win rate"
            unit="%"
            max={100}
          />
        </Card>
      )}
      {distribution.length > 0 && (
        <Card title="Estimate distribution" headingId="distribution-heading">
          <BarChart
            bars={distribution.map((d) => ({ label: d.value, value: d.count }))}
            title="Estimates you have voted"
            valueLabel="Votes"
          />
        </Card>
      )}
    </>
  )
}
