export default function Field({ label, hint, ...props }) {
  return (
    <label className="block">
      <span className="label">{label}</span>
      <input {...props} className="input" />
      {hint ? <span className="mt-1.5 block text-xs text-ink-500">{hint}</span> : null}
    </label>
  )
}
