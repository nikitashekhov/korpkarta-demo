import { useCallback, useEffect, useState } from 'react'
import { getTheme, setTheme } from './theme'
import type { Theme } from './theme'

export function useTheme() {
  const [theme, setLocal] = useState<Theme>(() =>
    document.documentElement.classList.contains('dark') ? 'dark' : getTheme(),
  )

  useEffect(() => {
    const onChange = (e: Event) => setLocal((e as CustomEvent<Theme>).detail)
    window.addEventListener('korpkarta-theme', onChange)
    return () => window.removeEventListener('korpkarta-theme', onChange)
  }, [])

  const toggle = useCallback(() => setTheme(theme === 'dark' ? 'light' : 'dark'), [theme])
  return { theme, setTheme, toggle }
}
