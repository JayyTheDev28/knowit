import { useTheme, type ThemePreference } from '../context/theme-context'
import { Dropdown } from './ui/Dropdown'

export function ThemeMenu({ placement = 'bottom' }: { placement?: 'top' | 'bottom' }) {
  const { preference, setPreference } = useTheme()
  const labels = { system: 'System', light: 'Light', dark: 'Dark' }
  return <Dropdown placement={placement} label={`Theme: ${labels[preference]}`} items={(['light', 'dark', 'system'] as ThemePreference[]).map(value => ({ label: labels[value], onSelect: () => setPreference(value) }))} />
}
