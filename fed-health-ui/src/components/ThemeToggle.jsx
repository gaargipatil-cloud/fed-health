import { Sun, Moon } from 'lucide-react'

export default function ThemeToggle({ theme, onToggle, className = '' }) {
  const dark = theme === 'dark'
  return (
    <button
      onClick={onToggle}
      aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}
      className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm transition ${className}`}
    >
      {dark ? <Sun size={16} /> : <Moon size={16} />}
      {dark ? 'Light mode' : 'Dark mode'}
    </button>
  )
}