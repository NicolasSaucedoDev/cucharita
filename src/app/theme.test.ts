import { afterEach, describe, expect, it, vi } from 'vitest'
import { applyTheme, getThemePreference, setThemePreference, watchSystemTheme } from './theme'

function mockMatchMedia(dark: boolean) {
  const listeners: Array<() => void> = []
  window.matchMedia = vi.fn().mockImplementation(() => ({
    matches: dark,
    addEventListener: (_: string, cb: () => void) => listeners.push(cb),
    removeEventListener: vi.fn(),
  }))
  return listeners
}

describe('theme', () => {
  afterEach(() => document.documentElement.classList.remove('dark'))

  it('defaults to system and follows the OS', () => {
    mockMatchMedia(true)
    expect(getThemePreference()).toBe('system')
    applyTheme('system')
    expect(document.documentElement).toHaveClass('dark')
  })

  it('persists an explicit choice and clears it for system', () => {
    mockMatchMedia(true)
    setThemePreference('light')
    expect(getThemePreference()).toBe('light')
    expect(document.documentElement).not.toHaveClass('dark')
    setThemePreference('system')
    expect(localStorage.getItem('cucharita.theme')).toBeNull()
  })

  it('reacts to OS changes only in system mode', () => {
    const listeners = mockMatchMedia(true)
    const stop = watchSystemTheme()
    listeners.forEach((l) => l())
    expect(document.documentElement).toHaveClass('dark')
    stop()
  })
})
