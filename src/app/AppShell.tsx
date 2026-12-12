import { useEffect } from 'react'
import { NavLink, Outlet, ScrollRestoration, useLocation } from 'react-router'
import { seedExampleIfFirstRun } from '../data/repo'
import { cx } from '../ui/cx'
import { Icon, type IconName } from '../ui/Icon'

const TABS: Array<{ to: string; label: string; icon: IconName; end?: boolean }> = [
  { to: '/', label: 'Recetas', icon: 'book', end: true },
  { to: '/guardar', label: 'Guardar', icon: 'plus' },
  { to: '/ajustes', label: 'Ajustes', icon: 'settings' },
]

let seeded = false

export function AppShell() {
  const { pathname } = useLocation()
  const showNav =
    pathname === '/' || pathname.startsWith('/guardar') || pathname.startsWith('/ajustes')

  useEffect(() => {
    if (seeded) return
    seeded = true
    void seedExampleIfFirstRun()
  }, [])

  return (
    <div className={cx('min-h-dvh', showNav && 'pb-[calc(4.5rem+env(safe-area-inset-bottom))]')}>
      <a
        href="#contenido"
        className="bg-surface sr-only z-50 rounded-md px-4 py-2 focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
      >
        Saltar al contenido
      </a>
      <div id="contenido">
        <Outlet />
      </div>
      {showNav && <BottomNav />}
      <ScrollRestoration />
    </div>
  )
}

function BottomNav() {
  return (
    <nav
      aria-label="Secciones"
      className="border-line bg-surface/95 fixed inset-x-0 bottom-0 z-40 border-t pb-[env(safe-area-inset-bottom)] backdrop-blur"
    >
      <ul className="mx-auto flex max-w-lg items-stretch justify-around">
        {TABS.map((tab) => (
          <li key={tab.to} className="flex-1">
            <NavLink
              to={tab.to}
              end={tab.end}
              className={({ isActive }) =>
                cx(
                  'flex min-h-16 flex-col items-center justify-center gap-0.5 text-xs font-semibold transition-colors',
                  isActive ? 'text-primary' : 'text-ink-muted hover:text-ink',
                )
              }
            >
              {({ isActive }) =>
                tab.icon === 'plus' ? (
                  <>
                    <span
                      className={cx(
                        'shadow-card flex size-10 items-center justify-center rounded-full transition-colors',
                        isActive
                          ? 'bg-primary-hover text-on-primary'
                          : 'bg-primary text-on-primary',
                      )}
                    >
                      <Icon name="plus" size={26} />
                    </span>
                    <span>{tab.label}</span>
                  </>
                ) : (
                  <>
                    <Icon name={tab.icon} size={26} />
                    <span>{tab.label}</span>
                    <span
                      className={cx(
                        'h-0.5 w-6 rounded-full',
                        isActive ? 'bg-primary' : 'bg-transparent',
                      )}
                      aria-hidden
                    />
                  </>
                )
              }
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  )
}

/** Simple top bar for inner screens. */
export function ScreenHeader({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <header className="mx-auto flex max-w-lg items-center gap-2 px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-2">
      <h1 className="flex-1 text-2xl font-extrabold text-balance">{title}</h1>
      {children}
    </header>
  )
}
