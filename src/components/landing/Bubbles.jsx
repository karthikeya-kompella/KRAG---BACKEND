const BUBBLES = [
  { left: '8%', size: 10, delay: 0, duration: 16 },
  { left: '18%', size: 6, delay: 4, duration: 13 },
  { left: '31%', size: 14, delay: 7, duration: 19 },
  { left: '44%', size: 8, delay: 2, duration: 15 },
  { left: '57%', size: 12, delay: 9, duration: 18 },
  { left: '69%', size: 7, delay: 5, duration: 14 },
  { left: '82%', size: 11, delay: 1, duration: 17 },
  { left: '92%', size: 9, delay: 8, duration: 20 },
]

export default function Bubbles({ tone = 'light' }) {
  const color = tone === 'light' ? 'bg-brand-300/35' : 'bg-white/20'
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      {BUBBLES.map((bubble) => (
        <span
          key={bubble.left}
          className={`absolute bottom-0 rounded-full ${color} animate-rise motion-reduce:hidden`}
          style={{
            left: bubble.left,
            width: bubble.size,
            height: bubble.size,
            animationDelay: `${bubble.delay}s`,
            animationDuration: `${bubble.duration}s`,
          }}
        />
      ))}
    </div>
  )
}
