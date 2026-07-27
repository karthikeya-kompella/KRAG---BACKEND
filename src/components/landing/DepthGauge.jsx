const MARKS = [
  { id: 'surface', label: 'Surface', depth: '0 m' },
  { id: 'ingest', label: 'Ingestion', depth: '120 m' },
  { id: 'retrieval', label: 'Retrieval', depth: '640 m' },
  { id: 'answers', label: 'Answers', depth: '1,900 m' },
  { id: 'trust', label: 'Governance', depth: '3,400 m' },
]

export default function DepthGauge({ active, dark }) {
  return (
    <nav
      aria-label="Page depth"
      className="pointer-events-none fixed left-6 top-1/2 z-30 hidden -translate-y-1/2 xl:block"
    >
      <ul className="space-y-6">
        {MARKS.map((mark) => {
          const isActive = mark.id === active
          return (
            <li key={mark.id} className="pointer-events-auto">
              <a href={`#${mark.id}`} className="group flex items-center gap-3">
                <span
                  className={`h-px transition-all duration-300 ${
                    isActive ? 'w-8' : 'w-4 group-hover:w-6'
                  } ${dark ? 'bg-white/60' : 'bg-ink-300'}`}
                />
                <span
                  className={`text-[11px] font-medium uppercase tracking-[0.16em] transition-colors ${
                    isActive
                      ? dark
                        ? 'text-white'
                        : 'text-ink-900'
                      : dark
                        ? 'text-white/45'
                        : 'text-ink-300'
                  }`}
                >
                  {mark.label}
                  <span className="ml-2 tabular-nums opacity-60">{mark.depth}</span>
                </span>
              </a>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
