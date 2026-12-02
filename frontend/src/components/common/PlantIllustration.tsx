import Box from '@mui/material/Box'
import { colors } from '../../theme'

type Kind = 'RAD' | 'BRO' | 'SUN' | string

const STYLE: Record<string, { stem: string; leaf: string; leafRx: number; leafRy: number; height: number }> = {
  RAD: { stem: colors.radish, leaf: '#6E8F4E', leafRx: 7, leafRy: 6, height: 44 },
  BRO: { stem: '#9DB58A', leaf: '#4F7A4F', leafRx: 6, leafRy: 4, height: 40 },
  SUN: { stem: '#E8E1C4', leaf: '#5E8C3A', leafRx: 11, leafRy: 6, height: 52 },
}

// Детерминированный «шум», чтобы ростки стояли неровно, но одинаково при каждой отрисовке.
const jitter = (i: number, k: number) => Math.sin(i * 12.9898 + k * 78.233) * 0.5

/** Ботаническая гравюра-заглушка: лоток с ростками, цвет и форма — по культуре. */
export function PlantIllustration({ kind, height = 140 }: { kind: Kind; height?: number }) {
  const s = STYLE[kind] ?? STYLE.BRO
  const sprouts = Array.from({ length: 11 }, (_, i) => {
    const x = 22 + i * 15 + jitter(i, 1) * 6
    const h = s.height + jitter(i, 2) * 12
    const lean = jitter(i, 3) * 10
    return { x, h, lean, i }
  })
  return (
    <Box
      component="svg"
      viewBox="0 0 200 120"
      role="img"
      aria-label="Иллюстрация микрозелени"
      sx={{ width: '100%', height, display: 'block', bgcolor: '#FBF7EC' }}
    >
      <defs>
        <pattern id={`hatch-${kind}`} width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <line x1="0" y1="0" x2="0" y2="4" stroke={colors.brass} strokeWidth="0.6" />
        </pattern>
      </defs>
      {sprouts.map(({ x, h, lean, i }) => {
        const top = { x: x + lean, y: 100 - h }
        return (
          <g key={i}>
            <path d={`M${x} 100 Q${x + lean / 3} ${100 - h / 2} ${top.x} ${top.y}`} stroke={s.stem} strokeWidth="2.2" fill="none" />
            <ellipse cx={top.x - s.leafRx * 0.8} cy={top.y} rx={s.leafRx} ry={s.leafRy} transform={`rotate(-25 ${top.x} ${top.y})`} fill={s.leaf} stroke={colors.ink} strokeWidth="0.5" />
            <ellipse cx={top.x + s.leafRx * 0.8} cy={top.y} rx={s.leafRx} ry={s.leafRy} transform={`rotate(25 ${top.x} ${top.y})`} fill={s.leaf} stroke={colors.ink} strokeWidth="0.5" />
          </g>
        )
      })}
      <rect x="10" y="98" width="180" height="16" fill={`url(#hatch-${kind})`} stroke={colors.ink} strokeWidth="0.8" />
      <rect x="10" y="98" width="180" height="4" fill="#6B5134" />
    </Box>
  )
}
