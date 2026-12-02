import { alpha, createTheme } from '@mui/material/styles'
import '@fontsource/playfair-display/600.css'
import '@fontsource/playfair-display/700.css'
import '@fontsource/lora/400.css'
import '@fontsource/lora/600.css'

/** Палитра викторианской оранжереи: зелень, латунь, слоновая кость, бордо. */
export const colors = {
  green: '#2F4F3A',
  greenLight: '#5B7B5E',
  brass: '#B08D57',
  brassLight: '#E6D9B8',
  ivory: '#F5EFE0',
  paper: '#FFFDF7',
  ink: '#2B2A26',
  burgundy: '#7A2E2E',
  ochre: '#A86B00',
  radish: '#8E3B6B',
}

const serifHeadings = '"Playfair Display", Georgia, serif'

export const theme = createTheme({
  palette: {
    primary: { main: colors.green, contrastText: colors.paper },
    secondary: { main: colors.brass, contrastText: colors.ink },
    error: { main: colors.burgundy },
    warning: { main: colors.ochre },
    success: { main: colors.greenLight },
    background: { default: colors.ivory, paper: colors.paper },
    text: { primary: colors.ink, secondary: '#6F6A5C' },
    divider: colors.brassLight,
  },
  shape: { borderRadius: 2 },
  typography: {
    fontFamily: 'Lora, Georgia, serif',
    h1: { fontFamily: serifHeadings, fontWeight: 700, fontSize: '2.2rem' },
    h2: { fontFamily: serifHeadings, fontWeight: 700, fontSize: '1.8rem' },
    h3: { fontFamily: serifHeadings, fontWeight: 600, fontSize: '1.4rem' },
    h4: { fontFamily: serifHeadings, fontWeight: 600, fontSize: '1.2rem' },
    h5: { fontFamily: serifHeadings, fontWeight: 600, fontSize: '1.05rem' },
    h6: { fontFamily: serifHeadings, fontWeight: 600, fontSize: '1rem' },
    overline: { letterSpacing: '0.12em', fontWeight: 600 },
    button: { textTransform: 'none', fontWeight: 600, letterSpacing: '0.02em' },
  },
  components: {
    MuiCard: {
      defaultProps: { elevation: 0 },
      styleOverrides: {
        // «Латунная табличка»: тонкая двойная рамка.
        root: {
          border: `1px solid ${colors.brass}`,
          boxShadow: `inset 0 0 0 3px ${colors.paper}, inset 0 0 0 4px ${colors.brassLight}`,
          backgroundImage: 'none',
        },
      },
    },
    MuiCardContent: { styleOverrides: { root: { padding: 20, '&:last-child': { paddingBottom: 20 } } } },
    MuiButton: { defaultProps: { disableElevation: true } },
    MuiChip: { styleOverrides: { root: { fontWeight: 600 } } },
    MuiDrawer: {
      styleOverrides: {
        paper: { backgroundColor: colors.green, color: colors.ivory, borderRight: `3px double ${colors.brass}` },
      },
    },
    MuiTableCell: {
      styleOverrides: {
        head: { fontFamily: serifHeadings, fontWeight: 600, color: colors.green },
        root: { borderBottomColor: alpha(colors.brass, 0.3) },
      },
    },
    MuiLinearProgress: {
      styleOverrides: {
        root: { height: 8, borderRadius: 4, backgroundColor: colors.brassLight },
      },
    },
  },
})
