import { Link } from 'react-router-dom'
import Logo from '../components/Logo.jsx'
import Reveal from '../components/landing/Reveal.jsx'
import Wave from '../components/landing/Wave.jsx'
import Bubbles from '../components/landing/Bubbles.jsx'
import DepthGauge from '../components/landing/DepthGauge.jsx'
import KragWordmark from '../components/landing/KragWordmark.jsx'
import TypingQuestion from '../components/landing/TypingQuestion.jsx'
import { useActiveSection, useScrollProgress } from '../hooks/useReveal.js'
import { ArrowRightIcon, KeyIcon, SearchIcon, ShieldIcon } from '../components/Icons.jsx'

const INGEST_STEPS = [
  {
    step: '01',
    title: 'Upload',
    body: 'Drop in your PDFs. Parsing, chunking and embedding run in the background.',
  },
  {
    step: '02',
    title: 'Index',
    body: 'Each chunk is stored inside your tenant only, never pooled with other companies.',
  },
  {
    step: '03',
    title: 'Ask',
    body: 'Your team asks in plain language; KRAG returns an answer with its sources.',
  },
]

const FEATURES = [
  {
    Icon: ShieldIcon,
    title: 'Tenant isolation',
    body: 'Each organisation operates in a dedicated workspace. Documents, embeddings and users never cross tenant boundaries.',
  },
  {
    Icon: SearchIcon,
    title: 'Hybrid retrieval',
    body: 'Semantic vector search combined with keyword matching surfaces the right passage for precise terms and open questions alike.',
  },
  {
    Icon: KeyIcon,
    title: 'Role-based access',
    body: 'Administrators manage documents and members; employees consume answers. Permissions are verified on every request.',
  },
]

const SECTION_IDS = ['surface', 'ingest', 'retrieval', 'answers', 'trust', 'resurface']
const DARK_SECTIONS = ['retrieval', 'answers', 'trust']

const METRICS = [
  { value: '100%', label: 'Tenant-scoped queries' },
  { value: '<2s', label: 'Typical cached response' },
  { value: 'PDF', label: 'Supported at launch' },
  { value: '2', label: 'Access roles' },
]

export default function Landing() {
  const progress = useScrollProgress()
  const active = useActiveSection(SECTION_IDS)
  const submerged = DARK_SECTIONS.includes(active)

  return (
    <div className="bg-depth-surface">
      <div
        aria-hidden
        className="fixed inset-x-0 top-0 z-40 h-0.5 origin-left bg-brand-500 transition-transform duration-150"
        style={{ transform: `scaleX(${progress})` }}
      />

      <DepthGauge active={active} dark={submerged} />

      <header
        className={`sticky top-0 z-30 border-b backdrop-blur transition-colors duration-500 ${
          submerged ? 'border-white/10 bg-depth-deep/80' : 'border-line bg-white/85'
        }`}
      >
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <Logo tone={submerged ? 'light' : 'dark'} />
          <div className="flex items-center gap-3">
            <Link
              to="/login"
              className={
                submerged
                  ? 'btn border border-white/20 bg-white/10 text-white hover:bg-white/15'
                  : 'btn-secondary'
              }
            >
              Sign In
            </Link>
            <Link to="/register" className="btn-primary">
              Get Started
            </Link>
          </div>
        </div>
      </header>

      {/* Surface */}
      <section id="surface" className="relative overflow-hidden bg-gradient-to-b from-white to-brand-50">
        <div
          aria-hidden
          className="pointer-events-none absolute -right-24 top-10 h-72 w-72 rounded-full bg-brand-100/70 blur-3xl"
        />
        <div className="relative mx-auto grid max-w-6xl gap-14 px-6 pb-24 pt-20 lg:grid-cols-[1.05fr_0.95fr] lg:items-center lg:pb-32 lg:pt-28">
          <div>
            <Reveal as="p" className="eyebrow">
              Multi-tenant retrieval platform
            </Reveal>
            <Reveal as="h1" delay={80} className="mt-4 text-4xl font-semibold leading-[1.08] tracking-tight text-ink-900 sm:text-6xl">
              Your company&apos;s knowledge,
              <span className="block text-brand-600">instantly searchable</span>
            </Reveal>
            <Reveal as="p" delay={160} className="mt-6 max-w-xl text-lg leading-relaxed text-ink-500">
              Below the surface of every organisation sits an ocean of documents. KRAG dives through
              it and returns governed, cited answers in seconds.
            </Reveal>
            <Reveal delay={240} className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link to="/register" className="btn-primary px-6 py-3 text-base">
                Get Started
                <ArrowRightIcon className="h-4 w-4" />
              </Link>
              <Link to="/login" className="btn-secondary px-6 py-3 text-base">
                Sign In
              </Link>
            </Reveal>
            <Reveal as="p" delay={320} className="mt-4 text-xs text-ink-500">
              No credit card required. Register your company in under a minute.
            </Reveal>
          </div>

          <Reveal delay={200} className="card p-6 shadow-float lg:animate-drift lg:motion-reduce:animate-none">
            <div className="flex items-center justify-between border-b border-line pb-4">
              <p className="text-sm font-semibold text-ink-900">Ask KRAG</p>
              <span className="rounded-full border border-line bg-slate-50 px-2 py-0.5 text-xs text-ink-500">
                Live example
              </span>
            </div>
            <div className="mt-5 space-y-4 text-sm">
              <div className="rounded-lg border border-line bg-canvas px-3.5 py-2.5 text-ink-500">
                <TypingQuestion />
              </div>
              <div className="max-w-[94%] rounded-lg rounded-bl-sm border border-line bg-white px-3.5 py-3 text-ink-700 shadow-card">
                Employees accrue 20 days of paid leave per year, accrued monthly.
                <div className="mt-3 border-t border-line pt-2 text-xs text-ink-500">
                  <p className="font-semibold uppercase tracking-wider text-ink-300">Sources</p>
                  <p className="mt-1">employee-handbook.pdf &mdash; Section 4.2 Paid time off</p>
                  <p>policy-addendum.pdf &mdash; Annexure B</p>
                </div>
              </div>
            </div>
          </Reveal>
        </div>

        <div className="mx-auto max-w-6xl px-6 pb-16">
          <div className="grid grid-cols-2 gap-6 border-t border-line pt-10 md:grid-cols-4">
            {METRICS.map((metric, index) => (
              <Reveal key={metric.label} delay={index * 90} className="text-center">
                <p className="text-3xl font-semibold tracking-tight text-ink-900">{metric.value}</p>
                <p className="mt-1 text-xs uppercase tracking-wider text-ink-500">{metric.label}</p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <Wave from="#eef2ff" to="#dbe4fb" />

      {/* Ingestion — shallow water */}
      <section id="ingest" className="relative overflow-hidden bg-[#dbe4fb]">
        <Bubbles tone="light" />
        <div className="relative mx-auto max-w-6xl px-6 py-24">
          <Reveal as="p" className="eyebrow">
            Descent 120 m &middot; Ingestion
          </Reveal>
          <Reveal as="h2" delay={80} className="mt-3 max-w-2xl text-3xl font-semibold tracking-tight sm:text-4xl">
            From scattered files to a single searchable body of knowledge
          </Reveal>
          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {INGEST_STEPS.map(({ step, title, body }, index) => (
              <Reveal key={step} delay={index * 120} className="card p-6 transition hover:shadow-raised">
                <span className="text-sm font-semibold text-brand-600">{step}</span>
                <h3 className="mt-3 text-lg font-semibold">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-500">{body}</p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <Wave from="#dbe4fb" to="#1e2a56" />

      {/* Retrieval — deep water */}
      <section id="retrieval" className="relative overflow-hidden bg-depth-mid text-slate-200">
        <Bubbles tone="dark" />
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 top-0 h-64 bg-gradient-to-b from-white/10 to-transparent"
        />
        <div className="relative mx-auto max-w-6xl px-6 py-28">
          <Reveal as="p" className="text-xs font-semibold uppercase tracking-[0.16em] text-brand-200">
            Descent 640 m &middot; Retrieval
          </Reveal>
          <Reveal as="h2" delay={80} className="mt-3 max-w-3xl text-3xl font-semibold tracking-tight text-white sm:text-4xl">
            Into the ocean of your knowledge sources
          </Reveal>
          <Reveal as="p" delay={140} className="mt-5 max-w-2xl text-lg leading-relaxed text-slate-300">
            Hybrid search sweeps every indexed chunk in your tenant, ranks what is relevant, and
            hands only that context to the model. The name says how it works.
          </Reveal>

          <div className="mt-14">
            <KragWordmark />
          </div>
        </div>
      </section>

      {/* Answers — deeper */}
      <section id="answers" className="relative overflow-hidden bg-depth-deep text-slate-200">
        <Bubbles tone="dark" />
        <div className="relative mx-auto grid max-w-6xl gap-12 px-6 py-28 lg:grid-cols-2 lg:items-center">
          <div>
            <Reveal as="p" className="text-xs font-semibold uppercase tracking-[0.16em] text-brand-200">
              Descent 1,900 m &middot; Answers
            </Reveal>
            <Reveal as="h2" delay={80} className="mt-3 text-3xl font-semibold tracking-tight text-white sm:text-4xl">
              Every answer surfaces with its evidence
            </Reveal>
            <Reveal as="p" delay={140} className="mt-5 max-w-xl leading-relaxed text-slate-300">
              Responses cite the documents they were drawn from, so reviewers can verify a claim
              instead of trusting it. Repeated questions are served from cache and marked as such.
            </Reveal>
            <Reveal delay={220} className="mt-8">
              <Link to="/register" className="btn-primary px-6 py-3 text-base">
                Start your workspace
                <ArrowRightIcon className="h-4 w-4" />
              </Link>
            </Reveal>
          </div>

          <Reveal delay={160} className="rounded-xl border border-white/12 bg-white/[0.05] p-6 backdrop-blur-sm lg:animate-sway lg:motion-reduce:animate-none">
            <div className="ml-auto w-fit max-w-[85%] rounded-lg rounded-br-sm bg-brand-500 px-3.5 py-2.5 text-sm text-white">
              Which vendors are approved for cloud hosting?
            </div>
            <div className="mt-4 rounded-lg rounded-bl-sm border border-white/10 bg-white/[0.06] px-4 py-3 text-sm leading-relaxed text-slate-200">
              <span className="mb-2 inline-flex rounded-md border border-white/15 px-2 py-0.5 text-xs text-slate-300">
                Cached
              </span>
              <p>
                Three vendors are approved for production workloads, each with a signed data
                processing agreement.
              </p>
              <div className="mt-3 border-t border-white/10 pt-2 text-xs text-slate-400">
                <p className="font-semibold uppercase tracking-wider text-slate-500">Sources</p>
                <p className="mt-1">vendor-policy.pdf &mdash; Approved suppliers</p>
                <p>security-review.pdf &mdash; Section 3</p>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* Governance — seabed */}
      <section id="trust" className="relative overflow-hidden bg-depth-abyss text-slate-200">
        <div className="relative mx-auto max-w-6xl px-6 py-28">
          <Reveal as="p" className="text-xs font-semibold uppercase tracking-[0.16em] text-brand-200">
            Descent 3,400 m &middot; Governance
          </Reveal>
          <Reveal as="h2" delay={80} className="mt-3 max-w-2xl text-3xl font-semibold tracking-tight text-white sm:text-4xl">
            Built for organisations, not demos
          </Reveal>
          <div className="mt-14 grid gap-6 md:grid-cols-3">
            {FEATURES.map(({ Icon, title, body }, index) => (
              <Reveal
                key={title}
                delay={index * 120}
                className="rounded-xl border border-white/10 bg-white/[0.04] p-6 transition hover:border-white/20 hover:bg-white/[0.07]"
              >
                <span className="grid h-10 w-10 place-items-center rounded-lg border border-white/15 bg-white/[0.06] text-brand-200">
                  <Icon className="h-5 w-5" />
                </span>
                <h3 className="mt-5 text-lg font-semibold text-white">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-300">{body}</p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <Wave from="#0b1229" to="#ffffff" />

      {/* Resurface / CTA */}
      <section id="resurface" className="bg-white">
        <div className="mx-auto max-w-6xl px-6 py-24">
          <Reveal className="card flex flex-col items-start justify-between gap-6 p-10 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-2xl font-semibold tracking-tight">
                Resurface with answers, not searches
              </h2>
              <p className="mt-2 text-sm text-ink-500">
                Register your company, invite your team and start asking questions today.
              </p>
            </div>
            <Link to="/register" className="btn-primary px-6 py-3 text-base">
              Get Started
              <ArrowRightIcon className="h-4 w-4" />
            </Link>
          </Reveal>
        </div>
      </section>

      <footer className="border-t border-line bg-white">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-6 px-6 py-10 sm:flex-row">
          <Logo />
          <div className="text-center sm:text-right">
            <p className="text-sm text-ink-500">
              &copy; {new Date().getFullYear()} KRAG. Retrieval augmented answers for your team.
            </p>
            <p className="mt-1 text-sm text-ink-900">
              Built by{' '}
              <span className="font-semibold tracking-tight text-brand-600">KARTHIKEYA</span>
            </p>
          </div>
        </div>
      </footer>
    </div>
  )
}
