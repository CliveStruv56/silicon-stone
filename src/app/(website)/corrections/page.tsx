import type { Metadata } from 'next'
import Link from 'next/link'

import { Footer, Header } from '@/components/layout'
import { usableCorrections } from '@/lib/corrections'
import { formatDate } from '@/lib/format'
import { sanityFetch } from '@/sanity/lib/live'
import { CORRECTED_ARTICLES_QUERY } from '@/sanity/lib/queries'

const description =
  'How Silicon and Stone handles corrections, and every published article that has been corrected, newest first.'

export const metadata: Metadata = {
  title: 'Corrections & Standards | Silicon and Stone',
  description,
  alternates: { canonical: '/corrections' },
  openGraph: { title: 'Corrections & Standards', description, type: 'website', url: '/corrections' },
  twitter: { card: 'summary_large_image', title: 'Corrections & Standards', description },
}

type CorrectedArticle = {
  _id: string
  title: string
  slug: string
  corrections?: Array<{ _key?: string; date?: string | null; note?: string | null; summary?: string | null }> | null
}

export default async function CorrectionsPage() {
  const { data } = await sanityFetch({
    query: CORRECTED_ARTICLES_QUERY,
    perspective: 'published',
    stega: false,
  })

  // One row per correction, newest first across all articles.
  const rows = ((data ?? []) as CorrectedArticle[])
    .flatMap((article) =>
      usableCorrections(article.corrections).map((c, i) => ({ article, correction: c, i })),
    )
    .sort((a, b) => new Date(b.correction.date).getTime() - new Date(a.correction.date).getTime())

  return (
    <div className="min-h-screen bg-slate-deep">
      <Header />
      <main>
        <header className="border-b border-border-subtle bg-surface-elevated">
          <div className="mx-auto max-w-7xl px-6 py-12 lg:px-8 lg:py-16">
            <div className="max-w-3xl">
              <div className="mb-4 font-mono text-xs font-semibold uppercase tracking-[0.16em] text-stone-teal">
                Standards
              </div>
              <h1 className="text-4xl font-semibold text-text-primary sm:text-5xl">
                Corrections &amp; Standards
              </h1>
              {/* PLACEHOLDER INTRO: the real copy is being drafted separately and
                  must pass fact-check before this page goes live. */}
              <p className="mt-5 max-w-2xl text-lg leading-relaxed text-text-muted">
                [Placeholder] The corrections policy and standards statement will appear here.
              </p>
            </div>
          </div>
        </header>
        <section className="mx-auto max-w-3xl px-6 py-10 lg:px-8 lg:py-14">
          <h2 className="mb-6 text-2xl font-semibold text-text-primary">Corrections log</h2>
          {rows.length > 0 ? (
            <ol className="space-y-6">
              {rows.map(({ article, correction, i }) => (
                <li
                  key={`${article._id}-${correction._key ?? i}`}
                  className="rounded-lg border border-border-subtle bg-stone-charcoal/50 p-5"
                >
                  <Link
                    href={`/analysis/${article.slug}`}
                    className="text-lg font-semibold text-text-primary hover:text-stone-teal"
                  >
                    {article.title}
                  </Link>
                  <p className="mt-1 text-sm text-text-muted">
                    <time dateTime={correction.date}>{formatDate(correction.date, 'long')}</time>
                  </p>
                  <p className="mt-2 italic text-text-muted">{correction.note}</p>
                  {correction.summary ? (
                    <p className="mt-1 text-sm text-text-muted">Changed: {correction.summary}</p>
                  ) : null}
                </li>
              ))}
            </ol>
          ) : (
            <p className="text-text-muted">No corrections have been published.</p>
          )}
        </section>
      </main>
      <Footer />
    </div>
  )
}
