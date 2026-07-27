import { useReveal } from '../../hooks/useReveal.js'

const LETTERS = [
  { letter: 'K', word: 'Knowledge', note: 'Everything your company has written down.' },
  { letter: 'R', word: 'Retrieval', note: 'The right passage, found across every document.' },
  { letter: 'A', word: 'Augmented', note: 'Context handed to the model, never invented.' },
  { letter: 'G', word: 'Generation', note: 'A written answer, with its sources attached.' },
]

export default function KragWordmark() {
  const [ref, visible] = useReveal({ threshold: 0.3 })

  return (
    <div ref={ref} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {LETTERS.map((item, index) => (
        <div
          key={item.letter}
          style={{ transitionDelay: `${index * 110}ms` }}
          className={`group relative overflow-hidden rounded-xl border border-white/10 bg-white/[0.04] p-6 transition-all duration-700 ease-out hover:border-white/25 hover:bg-white/[0.08] motion-reduce:transition-none ${
            visible ? 'translate-y-0 opacity-100' : 'translate-y-6 opacity-0'
          }`}
        >
          <span className="block text-5xl font-semibold tracking-tight text-white">
            {item.letter}
          </span>
          <span className="mt-3 block text-sm font-semibold uppercase tracking-[0.16em] text-brand-200">
            {item.word}
          </span>
          <p className="mt-3 text-sm leading-relaxed text-slate-300">{item.note}</p>
          <span className="absolute inset-x-6 bottom-0 h-px scale-x-0 bg-gradient-to-r from-transparent via-brand-300/70 to-transparent transition-transform duration-500 group-hover:scale-x-100" />
        </div>
      ))}
    </div>
  )
}
