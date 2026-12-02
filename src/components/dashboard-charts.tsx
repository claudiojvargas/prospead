import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { ChartNoAxesCombined } from 'lucide-react'
import { currency } from '../services/business'

export type Point = { name: string; value: number }
const palette = [
  '#a28afa',
  '#7664cf',
  '#5b82e6',
  '#58bead',
  '#e0ad6b',
  '#d380ad',
  '#778199',
]
const tooltip = {
  background: 'var(--panel-raised)',
  border: '1px solid var(--border)',
  borderRadius: 8,
  color: 'var(--fg)',
  fontSize: 12,
}
const tick = { fill: 'var(--muted)', fontSize: 11 }
function NoChart() {
  return (
    <div className="chart-empty">
      <ChartNoAxesCombined size={23} />
      <span>Sem dados suficientes</span>
    </div>
  )
}
export function Timeline({ values }: { values: Point[] }) {
  if (!values.length) return <NoChart />
  return (
    <div
      className="chart-area"
      role="img"
      aria-label={
        'Evolução cumulativa. ' +
        values.map((p) => p.name + ': ' + p.value).join(', ')
      }
    >
      <ResponsiveContainer width="100%" height="100%" minWidth={0}>
        <AreaChart
          data={values}
          margin={{ top: 10, right: 14, left: 4, bottom: 0 }}
        >
          <defs>
            <linearGradient id="timeline-fill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#9778f7" stopOpacity={0.39} />
              <stop offset="100%" stopColor="#9778f7" stopOpacity={0.025} />
            </linearGradient>
          </defs>
          <CartesianGrid
            vertical={false}
            stroke="var(--chart-grid)"
            strokeDasharray="4 4"
          />
          <XAxis
            dataKey="name"
            tick={tick}
            axisLine={false}
            tickLine={false}
            minTickGap={17}
            tickMargin={12}
          />
          <YAxis
            tick={tick}
            tickLine={false}
            axisLine={false}
            allowDecimals={false}
            width={31}
            tickMargin={8}
            domain={[0, (dataMax) => Math.max(4, Math.ceil(dataMax / 4) * 4)]}
          />
          <Tooltip
            contentStyle={tooltip}
            labelStyle={{ color: 'var(--muted)' }}
            formatter={(v) => [v, 'Empresas identificadas']}
          />
          <Area
            isAnimationActive={false}
            dataKey="value"
            type="monotone"
            stroke="#a48bff"
            strokeWidth={2.5}
            fill="url(#timeline-fill)"
            dot={false}
            activeDot={{
              r: 5,
              fill: '#b39aff',
              stroke: 'var(--panel)',
              strokeWidth: 2,
            }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  )
}
export function Distribution({
  values,
  money = false,
  pie = false,
}: {
  values: Point[]
  money?: boolean
  pie?: boolean
}) {
  if (!values.some((p) => p.value > 0)) return <NoChart />
  return (
    <div
      className="chart-area distribution"
      role="img"
      aria-label={values
        .map((p) => p.name + ': ' + (money ? currency(p.value) : p.value))
        .join(', ')}
    >
      <ResponsiveContainer width="100%" height="100%" minWidth={0}>
        {pie ? (
          <PieChart>
            <Pie
              data={values}
              dataKey="value"
              nameKey="name"
              innerRadius="55%"
              outerRadius="82%"
              stroke="var(--panel)"
              strokeWidth={2}
            >
              {values.map((p, i) => (
                <Cell key={p.name} fill={palette[i % palette.length]} />
              ))}
            </Pie>
            <Tooltip
              contentStyle={tooltip}
              itemStyle={{ color: 'var(--fg)' }}
            />
          </PieChart>
        ) : (
          <BarChart
            data={values}
            layout="vertical"
            margin={{ right: 18, left: 6, top: 7, bottom: 0 }}
          >
            <CartesianGrid
              horizontal={false}
              stroke="var(--chart-grid)"
              strokeDasharray="4 4"
            />
            <XAxis
              type="number"
              tick={tick}
              allowDecimals={money}
              tickLine={false}
              axisLine={false}
            />
            <YAxis
              type="category"
              dataKey="name"
              width={112}
              tick={tick}
              tickLine={false}
              axisLine={false}
            />
            <Tooltip
              contentStyle={tooltip}
              itemStyle={{ color: 'var(--fg)' }}
              cursor={{ fill: 'var(--hover)' }}
              formatter={(v) => [
                money ? currency(Number(v)) : v,
                money ? 'Potencial' : 'Empresas',
              ]}
            />
            <Bar
              dataKey="value"
              fill={palette[0]}
              radius={[0, 5, 5, 0]}
              maxBarSize={15}
            />
          </BarChart>
        )}
      </ResponsiveContainer>
      {pie && (
        <div className="key-legend">
          {values.map((p, i) => (
            <span key={p.name}>
              <i style={{ background: palette[i % palette.length] }} />
              {p.name} <strong>{p.value}</strong>
            </span>
          ))}
        </div>
      )}
    </div>
  )
}
