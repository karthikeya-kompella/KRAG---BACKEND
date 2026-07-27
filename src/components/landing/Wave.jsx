export default function Wave({ from = '#f8fafc', to = '#eef2ff', flip = false, className = '' }) {
  return (
    <div
      aria-hidden
      className={`pointer-events-none relative -mb-px w-full ${flip ? 'rotate-180' : ''} ${className}`}
      style={{ backgroundColor: from }}
    >
      <svg viewBox="0 0 1440 120" preserveAspectRatio="none" className="block h-16 w-full sm:h-24">
        <path
          fill={to}
          d="M0,64 C240,120 480,8 720,40 C960,72 1200,120 1440,72 L1440,120 L0,120 Z"
        />
        <path
          fill={to}
          opacity="0.45"
          d="M0,88 C260,40 520,120 780,88 C1040,56 1240,32 1440,56 L1440,120 L0,120 Z"
        />
      </svg>
    </div>
  )
}
