import Box from '@mui/material/Box'
import { CartesianGrid, Line, LineChart, ReferenceArea, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { colors } from '../../theme'
import type { ClimateStatusRead, Reading } from '../../types'
import { formatDateTime, formatTemperature, formatTime } from '../../utils/format'
import { comfortBand } from '../../utils/garden'

export function TemperatureChart({ readings, climate, height = 240 }: { readings: Reading[]; climate?: ClimateStatusRead | null; height?: number }) {
  const band = comfortBand(climate)
  const data = readings.map((r) => ({ t: r.timestamp, value: r.temperature_c }))
  const values = data.map((d) => d.value)
  const domainLo = Math.floor(Math.min(...values, band?.[0] ?? Infinity) - 0.5)
  const domainHi = Math.ceil(Math.max(...values, band?.[1] ?? -Infinity) + 0.5)

  return (
    <Box sx={{ width: '100%', height }} role="img" aria-label="График температуры за 24 часа">
      <ResponsiveContainer>
        <LineChart data={data} margin={{ top: 8, right: 12, bottom: 0, left: -12 }}>
          <CartesianGrid stroke={colors.brassLight} strokeDasharray="2 4" vertical={false} />
          {band && <ReferenceArea y1={band[0]} y2={band[1]} fill={colors.greenLight} fillOpacity={0.1} ifOverflow="extendDomain" />}
          <XAxis dataKey="t" tickFormatter={formatTime} minTickGap={40} tick={{ fill: '#6F6A5C', fontSize: 12 }} stroke={colors.brass} />
          <YAxis domain={[domainLo, domainHi]} tick={{ fill: '#6F6A5C', fontSize: 12 }} stroke={colors.brass} unit="°" />
          <Tooltip
            labelFormatter={(t) => formatDateTime(String(t))}
            formatter={(v) => [formatTemperature(Number(v)), 'Температура']}
            contentStyle={{ fontFamily: 'Lora, serif', borderColor: colors.brass }}
          />
          <Line type="monotone" dataKey="value" stroke={colors.green} strokeWidth={2} dot={false} isAnimationActive={false} />
        </LineChart>
      </ResponsiveContainer>
    </Box>
  )
}
