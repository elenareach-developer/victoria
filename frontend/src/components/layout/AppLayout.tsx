import MenuIcon from '@mui/icons-material/Menu'
import AppBar from '@mui/material/AppBar'
import Box from '@mui/material/Box'
import Chip from '@mui/material/Chip'
import Drawer from '@mui/material/Drawer'
import IconButton from '@mui/material/IconButton'
import List from '@mui/material/List'
import ListItemButton from '@mui/material/ListItemButton'
import ListItemIcon from '@mui/material/ListItemIcon'
import ListItemText from '@mui/material/ListItemText'
import Toolbar from '@mui/material/Toolbar'
import Typography from '@mui/material/Typography'
import useMediaQuery from '@mui/material/useMediaQuery'
import { Suspense, useState } from 'react'
import { NavLink, Outlet } from 'react-router-dom'
import { colors, theme } from '../../theme'
import { Ornament } from '../common/Ornament'
import { QueryState } from '../common/QueryState'
import { EventsPanel } from './EventsPanel'
import { NAV_ITEMS } from './navigation'

const DRAWER_WIDTH = 248
const EVENTS_WIDTH = 300

function Navigation({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <Box component="nav" aria-label="Основное меню" sx={{ py: 3 }}>
      <Box sx={{ px: 3, mb: 3 }}>
        <Typography variant="h3" component="p" sx={{ color: colors.ivory, lineHeight: 1.1 }}>
          Winter Garden
        </Typography>
        <Typography variant="body2" sx={{ color: colors.brassLight, fontStyle: 'italic' }}>
          Зимний сад · est. 1887
        </Typography>
        <Box sx={{ mt: 1.5 }}>
          <Ornament width={160} />
        </Box>
      </Box>
      <List>
        {NAV_ITEMS.map(({ to, label, icon: Icon, comingIn }) =>
          comingIn ? (
            <ListItemButton key={to} disabled sx={{ mx: 1.5, opacity: '0.55 !important' }}>
              <ListItemIcon sx={{ color: 'inherit', minWidth: 40 }}>
                <Icon />
              </ListItemIcon>
              <ListItemText primary={label} />
              <Chip label="скоро" size="small" sx={{ color: colors.brassLight, borderColor: colors.brass }} variant="outlined" />
            </ListItemButton>
          ) : (
            <ListItemButton
              key={to}
              component={NavLink}
              to={to}
              end={to === '/'}
              onClick={onNavigate}
              sx={{
                mx: 1.5,
                borderRadius: 1,
                '&.active': {
                  bgcolor: 'rgba(230, 217, 184, 0.16)',
                  boxShadow: `inset 3px 0 0 ${colors.brass}`,
                },
              }}
            >
              <ListItemIcon sx={{ color: colors.brassLight, minWidth: 40 }}>
                <Icon />
              </ListItemIcon>
              <ListItemText primary={label} />
            </ListItemButton>
          ),
        )}
      </List>
    </Box>
  )
}

export function AppLayout() {
  const desktop = useMediaQuery(theme.breakpoints.up('md'))
  const wide = useMediaQuery(theme.breakpoints.up('lg'))
  const [open, setOpen] = useState(false)

  return (
    <Box sx={{ display: 'flex', minHeight: '100vh' }}>
      {desktop ? (
        <Drawer variant="permanent" sx={{ width: DRAWER_WIDTH, '& .MuiDrawer-paper': { width: DRAWER_WIDTH } }}>
          <Navigation />
        </Drawer>
      ) : (
        <>
          <AppBar position="fixed" color="primary" elevation={0}>
            <Toolbar>
              <IconButton color="inherit" edge="start" aria-label="Открыть меню" onClick={() => setOpen(true)}>
                <MenuIcon />
              </IconButton>
              <Typography variant="h4" component="p" sx={{ ml: 1 }}>
                Winter Garden
              </Typography>
            </Toolbar>
          </AppBar>
          <Drawer open={open} onClose={() => setOpen(false)} sx={{ '& .MuiDrawer-paper': { width: DRAWER_WIDTH } }}>
            <Navigation onNavigate={() => setOpen(false)} />
          </Drawer>
        </>
      )}

      <Box component="main" sx={{ flex: 1, minWidth: 0, p: { xs: 2, md: 4 }, pt: { xs: 10, md: 4 } }}>
        {/* Страницы ленивые: пока грузится код страницы, меню и панель остаются на месте. */}
        <Suspense fallback={<QueryState isLoading error={null} skeletonRows={6}>{null}</QueryState>}>
          <Outlet />
        </Suspense>
      </Box>

      {wide && (
        <Box
          component="aside"
          aria-label="События оранжереи"
          sx={{ width: EVENTS_WIDTH, flexShrink: 0, borderLeft: 1, borderColor: 'divider', p: 3, bgcolor: '#FBF7EC' }}
        >
          <EventsPanel />
        </Box>
      )}
    </Box>
  )
}
