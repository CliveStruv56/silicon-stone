import type { Metadata } from 'next'
import Link from 'next/link'
import { Header, Footer } from '@/components/layout'
import { JsonLd } from '@/components/seo/JsonLd'
import { FollowOnOffering } from '@/components/advisory/FollowOnOffering'
import { RULE_PACK } from '@/lib/rulepack'
import { deadlinesOn, nextDeadline } from '@/lib/ai-act-deadlines'
import { offeringById } from '@/lib/offering'
import { absoluteUrl } from '@/lib/site'

/**
 * The AI Act deadline tracker. Every date on this page is read from the pinned
 * rule pack's timeline.json through src/lib/ai-act-deadlines.ts; a test fails if
 * this file types a date of its own. Status ("in force" / "upcoming") is worked
 * out on the day the page renders, and the page revalidates daily, so a
 * milestone flips on its date without a deploy.
 */

export const revalidate = 86_400

const title = 'EU AI Act Timeline and Deadlines'
const description =
  'Every EU AI Act application date in one place, as amended by the Digital Omnibus: what is in force today, what comes next, and how UK and US organisations are caught.'

export const metadata: Metadata = {
  title: `${title} | Silicon and Stone`,
  description,
  alternates: { canonical: '/ai-act-deadlines' },
  openGraph: { title, description, type: 'website', url: '/ai-act-deadlines' },
  twitter: { card: 'summary_large_image', title, description },
}

const briefing = offeringById('advisory-briefing')
const { manifest } = RULE_PACK

function ukDate(iso: string): string {
  return new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
}

function daysLabel(days: number): string {
  return days === 1 ? '1 day to go' : `${days.toLocaleString('en-GB')} days to go`
}

export default function AiActDeadlinesPage() {
  const deadlines = deadlinesOn(RULE_PACK, new Date())
  const next = nextDeadline(deadlines)
  const inForce = deadlines.filter((d) => d.status === 'in-force')

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'WebPage',
          name: title,
          description,
          url: absoluteUrl('/ai-act-deadlines'),
          dateModified: manifest.lastReviewed,
          author: { '@type': 'Person', name: 'Clive Struver', url: absoluteUrl('/authors/clive-struver') },
          citation: manifest.provenance.url,
        }}
      />
      <main className="flex-1">
        <section className="border-b border-border-subtle bg-slate-deep">
          <div className="mx-auto max-w-5xl px-6 py-12 lg:px-8 lg:py-20">
            <p className="mb-5 text-sm text-stone-teal">A reference for business leaders</p>
            <h1 className="max-w-4xl text-4xl font-bold tracking-tight text-text-primary sm:text-5xl">
              EU AI Act timeline and deadlines
            </h1>
            <p className="mt-6 max-w-3xl text-lg leading-relaxed text-text-muted">
              {inForce.length} of the Act’s {deadlines.length} application milestones are in force today.
              {next ? (
                <>
                  {' '}The next lands on{' '}
                  <time dateTime={next.iso} className="text-text-primary">{next.entry.date}</time> ({daysLabel(next.daysUntil)}):{' '}
                  <strong className="text-text-primary">{next.entry.label}</strong>.
                </>
              ) : (
                ' Every milestone in the pinned text has now passed.'
              )}
            </p>
            <p className="mt-5 max-w-3xl text-sm leading-relaxed text-text-muted">
              Dates as amended by the Digital Omnibus on AI, read from the same versioned rule pack as our Compliance Checker.
            </p>
          </div>
        </section>

        <div className="mx-auto max-w-5xl px-6 py-12 lg:px-8">
          <section id="timeline" aria-labelledby="timeline-heading">
            <h2 id="timeline-heading" className="text-2xl font-semibold text-text-primary">When does the EU AI Act apply?</h2>
            <p className="mt-4 max-w-3xl leading-relaxed text-text-muted">
              The Act applies in stages. Which dates matter to you depends on what your AI systems do and your role in supplying or using them.
            </p>
            <ol className="mt-10 ml-2 border-l-2 border-stone-teal/40">
              {deadlines.map((d) => (
                <li key={d.entry.basis + d.iso} className="relative pb-9 pl-7 last:pb-0">
                  <span
                    aria-hidden="true"
                    className={`absolute -left-[7px] top-1.5 h-3 w-3 rounded-full ${d.status === 'in-force' ? 'bg-stone-teal' : 'border-2 border-stone-teal bg-slate-deep'}`}
                  />
                  <p className="text-lg font-semibold text-stone-teal">
                    <time dateTime={d.iso}>{d.entry.date}</time>{' '}
                    <span className="ml-3 rounded-full border border-border-subtle px-2 py-0.5 align-middle text-xs font-medium text-text-muted">
                      {d.status === 'in-force' ? 'In force' : daysLabel(d.daysUntil)}
                    </span>
                  </p>
                  <h3 className="mt-1 text-lg text-text-primary">{d.entry.label}</h3>
                  <p className="mt-2 max-w-2xl text-sm leading-relaxed text-text-muted">{d.entry.detail}</p>
                  <p className="mt-2 text-xs text-text-muted">{d.entry.basis}</p>
                </li>
              ))}
            </ol>
            <p className="mt-8 max-w-3xl text-sm leading-relaxed text-text-muted">
              These are the main milestones, not a single deadline for every AI system. Classification, your role and transitional provisions all matter.{' '}
              <Link href="/digital-omnibus" className="text-stone-teal underline underline-offset-4">What the Digital Omnibus changed, and why</Link>.
            </p>
          </section>

          <section id="uk" aria-labelledby="uk-heading" className="mt-16">
            <h2 id="uk-heading" className="text-2xl font-semibold text-text-primary">Does the EU AI Act apply to UK companies?</h2>
            <p className="mt-4 max-w-3xl leading-relaxed text-text-muted">
              It can. Where your organisation is established does not settle the question. The Act reaches providers placing AI systems on the EU market wherever they are based, and providers and deployers outside the EU where the output of their AI system is used in the EU.{' '}
              <Link href="/tools/compliance-checker/provisions/2" className="text-stone-teal underline underline-offset-4">Read Article 2</Link>.
            </p>
            <p className="mt-4 max-w-3xl leading-relaxed text-text-muted">
              A provider outside the EU of a high-risk system must also appoint an authorised representative established in the EU before making the system available there.{' '}
              <Link href="/tools/compliance-checker/provisions/22" className="text-stone-teal underline underline-offset-4">Read Article 22</Link>.
              US organisations face the same tests;{' '}
              <Link href="/us-executive-guide" className="text-stone-teal underline underline-offset-4">see the US Executive’s Guide</Link>.
            </p>
          </section>

          <section id="check" aria-labelledby="check-heading" className="mt-16 rounded-lg border border-border-subtle p-6">
            <h2 id="check-heading" className="text-xl font-semibold text-text-primary">Which of these dates apply to you?</h2>
            <p className="mt-3 max-w-3xl leading-relaxed text-text-muted">
              Answer eight questions about your organisation in the free Exposure Check: whether the Act reaches you, which areas apply and the dates that follow. For one system in depth, use the Compliance Checker.
            </p>
            <p className="mt-5">
              <Link href="/tools/exposure-check" className="font-medium text-stone-teal underline underline-offset-4">Start the Exposure Check</Link>
            </p>
          </section>
        </div>

        <FollowOnOffering
          offering={briefing}
          eyebrow="Apply these dates to your organisation"
          intro="A timeline tells you when. A briefing works through which of these dates reach your systems, your role and your suppliers, and what to do first."
          ctaLabel="Explore the Advisory Briefing"
          note="Document review is scoped separately."
        />

        <div className="mx-auto max-w-5xl px-6 pb-12 lg:px-8">
          <p className="text-xs leading-relaxed text-text-muted">
            Source: {manifest.provenance.instrument}, consolidated text CELEX {manifest.provenance.celex}. Rule pack {manifest.version}, last checked{' '}
            <time dateTime={manifest.lastReviewed}>{ukDate(manifest.lastReviewed)}</time>. This page is a reference to the text of the Act, not legal advice.
          </p>
        </div>
      </main>
      <Footer />
    </div>
  )
}
