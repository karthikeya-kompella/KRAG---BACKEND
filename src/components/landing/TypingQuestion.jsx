import { useEffect, useState } from 'react'

const QUESTIONS = [
  'What is our refund policy?',
  'How many paid leave days do employees get?',
  'Which vendors are approved for cloud hosting?',
]

export default function TypingQuestion() {
  const [index, setIndex] = useState(0)
  const [text, setText] = useState('')
  const [deleting, setDeleting] = useState(false)

  useEffect(() => {
    const full = QUESTIONS[index]
    if (!deleting && text === full) {
      const hold = setTimeout(() => setDeleting(true), 1800)
      return () => clearTimeout(hold)
    }
    if (deleting && text === '') {
      setDeleting(false)
      setIndex((i) => (i + 1) % QUESTIONS.length)
      return undefined
    }
    const timer = setTimeout(
      () => setText(deleting ? full.slice(0, text.length - 1) : full.slice(0, text.length + 1)),
      deleting ? 28 : 52,
    )
    return () => clearTimeout(timer)
  }, [text, deleting, index])

  return (
    <span className="text-ink-900">
      {text}
      <span className="ml-0.5 inline-block h-4 w-px animate-caret bg-brand-600 align-middle" />
    </span>
  )
}
