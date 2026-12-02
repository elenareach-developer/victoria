import Box from '@mui/material/Box'
import { colors } from '../../theme'

/** Викторианский разделитель: линии и ромб с листьями. */
export function Ornament({ width = 180 }: { width?: number }) {
  return (
    <Box component="svg" viewBox="0 0 180 16" width={width} height={16} aria-hidden sx={{ display: 'block' }}>
      <line x1="0" y1="8" x2="70" y2="8" stroke={colors.brass} strokeWidth="1" />
      <line x1="110" y1="8" x2="180" y2="8" stroke={colors.brass} strokeWidth="1" />
      <path d="M90 2 L96 8 L90 14 L84 8 Z" fill="none" stroke={colors.brass} />
      <path d="M84 8 C78 2, 72 4, 70 8 C72 12, 78 14, 84 8" fill={colors.brassLight} stroke={colors.brass} strokeWidth="0.8" />
      <path d="M96 8 C102 2, 108 4, 110 8 C108 12, 102 14, 96 8" fill={colors.brassLight} stroke={colors.brass} strokeWidth="0.8" />
    </Box>
  )
}
