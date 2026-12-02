import type { SvgIconComponent } from '@mui/icons-material'
import GrassOutlined from '@mui/icons-material/GrassOutlined'
import LocalFloristOutlined from '@mui/icons-material/LocalFloristOutlined'
import MenuBookOutlined from '@mui/icons-material/MenuBookOutlined'
import SettingsOutlined from '@mui/icons-material/SettingsOutlined'
import StorefrontOutlined from '@mui/icons-material/StorefrontOutlined'
import ThermostatOutlined from '@mui/icons-material/ThermostatOutlined'
import YardOutlined from '@mui/icons-material/YardOutlined'

export interface NavItem {
  to: string
  label: string
  icon: SvgIconComponent
  /** Номер спринта, в котором появится раздел; undefined — уже доступен. */
  comingIn?: number
}

export const NAV_ITEMS: NavItem[] = [
  { to: '/', label: 'Главная', icon: YardOutlined },
  { to: '/plants', label: 'Каталог растений', icon: LocalFloristOutlined },
  { to: '/batches', label: 'Посадки', icon: GrassOutlined },
  { to: '/climate', label: 'Климат', icon: ThermostatOutlined, comingIn: 3 },
  { to: '/journal', label: 'Дневник', icon: MenuBookOutlined, comingIn: 4 },
  { to: '/business', label: 'Бизнес', icon: StorefrontOutlined, comingIn: 4 },
  { to: '/settings', label: 'Настройки', icon: SettingsOutlined, comingIn: 5 },
]
