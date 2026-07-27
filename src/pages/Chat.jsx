import { useEffect, useRef, useState } from 'react'
import { api } from '../lib/api.js'
import Spinner from '../components/Spinner.jsx'
import PageHeader from '../components/PageHeader.jsx'
import { ChatIcon, SendIcon } from '../components/Icons.jsx'

const SUGGESTIONS = [
  'What is our refund policy?',
  'How many paid leave days do employees get?',
  'Summarise the security policy.',
]

function sourceLabel(source, index) {
  if (typeof source === 'string') return source
  return (
    source?.filename ?? source?.title ?? source?.document ?? source?.source ?? `Source ${index + 1}`
  )
}

function sourceSnippet(source) {
  if (typeof source === 'string') return null
  return source?.snippet ?? source?.text ?? source?.content ?? null
}

export default function Chat() {
  const [messages, setMessages] = useState([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const bottomRef = useRef(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, loading])

  async function ask(query) {
    if (!query || loading) return
    setInput('')
    setMessages((prev) => [...prev, { role: 'user', text: query }])
    setLoading(true)
    try {
      const data = await api.chatQuery(query)
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: data?.answer ?? 'No answer returned.',
          sources: Array.isArray(data?.sources) ? data.sources : [],
          cached: data?.cached === true,
        },
      ])
    } catch (err) {
      setMessages((prev) => [...prev, { role: 'assistant', text: err.message, error: true }])
    } finally {
      setLoading(false)
    }
  }

  function handleSubmit(event) {
    event.preventDefault()
    ask(input.trim())
  }

  return (
    <div className="flex h-[calc(100vh-9.5rem)] flex-col">
      <PageHeader title="Chat" description="Ask questions answered from your indexed documents." />

      <div className="card mt-6 flex-1 overflow-y-auto p-4 sm:p-6">
        {messages.length === 0 && !loading ? (
          <div className="mx-auto max-w-md py-12 text-center">
            <span className="mx-auto grid h-12 w-12 place-items-center rounded-full border border-line bg-canvas text-ink-300">
              <ChatIcon className="h-6 w-6" />
            </span>
            <p className="mt-4 text-sm font-medium text-ink-900">Start a conversation</p>
            <p className="mt-1 text-sm text-ink-500">
              Answers are generated from your documents and include their sources.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-2">
              {SUGGESTIONS.map((suggestion) => (
                <button
                  key={suggestion}
                  type="button"
                  onClick={() => ask(suggestion)}
                  className="rounded-full border border-line bg-white px-3.5 py-1.5 text-xs font-medium text-ink-700 transition hover:border-brand-200 hover:bg-brand-50 hover:text-brand-700"
                >
                  {suggestion}
                </button>
              ))}
            </div>
          </div>
        ) : null}

        <div className="space-y-5">
          {messages.map((message, index) => (
            <div
              key={index}
              className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[85%] rounded-xl px-4 py-3 text-sm leading-relaxed ${
                  message.role === 'user'
                    ? 'rounded-br-sm bg-brand-600 text-white'
                    : message.error
                      ? 'rounded-bl-sm border border-red-200 bg-red-50 text-red-800'
                      : 'rounded-bl-sm border border-line bg-canvas text-ink-700'
                }`}
              >
                {message.cached ? (
                  <span className="mb-2 inline-flex items-center rounded-md border border-line bg-white px-2 py-0.5 text-xs font-medium text-ink-500">
                    Cached
                  </span>
                ) : null}
                <p className="whitespace-pre-wrap">{message.text}</p>
                {message.sources?.length ? (
                  <div className="mt-3 border-t border-line pt-3">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-300">
                      Sources
                    </p>
                    <ul className="mt-2 space-y-1.5">
                      {message.sources.map((source, i) => (
                        <li key={i} className="text-xs text-ink-500">
                          <span className="font-medium text-ink-700">{sourceLabel(source, i)}</span>
                          {sourceSnippet(source) ? <span> &mdash; {sourceSnippet(source)}</span> : null}
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}
              </div>
            </div>
          ))}

          {loading ? (
            <div className="flex justify-start">
              <div className="flex items-center gap-3 rounded-xl rounded-bl-sm border border-line bg-canvas px-4 py-3 text-sm text-ink-500">
                <Spinner className="h-4 w-4" /> Searching your knowledge base
              </div>
            </div>
          ) : null}
          <div ref={bottomRef} />
        </div>
      </div>

      <form onSubmit={handleSubmit} className="mt-4 flex gap-3">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask a question about your documents"
          className="input py-3"
        />
        <button type="submit" disabled={loading || !input.trim()} className="btn-primary px-5 py-3">
          <SendIcon className="h-4 w-4" />
          Send
        </button>
      </form>
      <p className="mt-2 text-xs text-ink-300">
        Responses may take a few seconds while the model retrieves and composes an answer.
      </p>
    </div>
  )
}
