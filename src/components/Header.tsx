export function Header() {
  return (
    <header className="border-b-2 border-temple-brass bg-temple-surface">
      <div className="mx-auto flex max-w-4xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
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
            <path d="M16 4c1.5 2 2.2 3.7 1.3 5.2-.7 1.1-2 1.1-2.6 0C13.8 7.7 14.5 6 16 4Z" fill="currentColor" />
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
      </div>
    </header>
  )
}
