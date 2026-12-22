import { NavLink } from 'react-router'

function navLinkClass({ isActive }: { isActive: boolean }): string {
  const base =
    'inline-flex min-h-9 items-center rounded-md px-3 py-1.5 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-temple-action'
  if (isActive) {
    return `${base} bg-temple-action text-temple-bg`
  }
  return `${base} border border-temple-border bg-temple-bg text-temple-ink hover:border-temple-action`
}

export function Header() {
  return (
    <header className="border-b-2 border-temple-brass bg-temple-surface">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-3">
          <svg
            aria-hidden="true"
            viewBox="0 0 32 32"
            className="h-8 w-8 shrink-0 text-temple-brass"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path
              d="M16 4c1.5 2 2.2 3.7 1.3 5.2-.7 1.1-2 1.1-2.6 0C13.8 7.7 14.5 6 16 4Z"
              fill="currentColor"
            />
            <path d="M9 14h14l-2 4H11l-2-4Z" />
            <path d="M16 18v7" />
            <path d="M11 26h10" />
            <path d="M12.5 25h7" />
          </svg>
          <div>
            <p className="text-xs font-medium tracking-wider uppercase text-temple-muted">
              Travancore Devaswom Board
            </p>
            <h1 className="font-serif text-lg font-bold leading-tight text-temple-ink sm:text-xl">
              Prasadam Pre-Order
            </h1>
          </div>
        </div>

        <nav aria-label="Main navigation" className="flex flex-wrap gap-2">
          <NavLink to="/" end className={navLinkClass}>
            Order Prasadam
          </NavLink>
          <NavLink to="/orders" className={navLinkClass}>
            Staff Orders
          </NavLink>
        </nav>
      </div>
    </header>
  )
}
