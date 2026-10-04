import type { Metadata } from 'next'
import Link from 'next/link'
import { Header, Footer } from '@/components/layout'
import { JsonLd } from '@/components/seo/JsonLd'
import { buildToolSchema } from '@/lib/seo'
import { ExposureCheck } from '@/components/tools/exposure/ExposureCheck'

const title = 'Does the EU AI Act Apply to Your Company? Free Exposure Check'
const description =
  'Eight questions, two minutes: whether the EU AI Act reaches your UK, US or EU organisation, which areas apply, and the dates that follow. Rule-based, citing the text of the Act.'

export const metadata: Metadata = {
  title: `${title} | Silicon and Stone`,
  description,
  alternates: { canonical: '/tools/exposure-check' },
  openGraph: { title, description, type: 'website', url: '/tools/exposure-check' },
}

export default function ExposureCheckPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <JsonLd data={buildToolSchema({ name: 'EU AI Act Exposure Check', description, path: '/tools/exposure-check' })} />
      <main className="flex-1 bg-background">
        <section className="border-b border-border-subtle bg-slate-deep">
          <div className="mx-auto max-w-4xl px-6 py-12 lg:px-8 lg:py-16">
            <p className="mb-5 text-sm text-stone-teal">Free tool · about two minutes</p>
            <h1 className="text-4xl font-bold tracking-tight text-text-primary sm:text-5xl">Does the EU AI Act apply to your company?</h1>
            <p className="mt-6 max-w-3xl text-lg leading-relaxed text-text-muted">
              Answer eight questions about your organisation as a whole. You get a scope verdict, the areas of the Act that reach you with their dates, and which systems to check in detail.
            </p>
            <p className="mt-4 max-w-3xl text-sm leading-relaxed text-text-muted">
              For a single AI system, use the <Link href="/tools/compliance-checker" className="text-stone-teal underline underline-offset-4">Compliance Checker</Link> instead.
            </p>
          </div>
        </section>
        <div className="mx-auto max-w-4xl px-6 py-10 lg:px-8">
          <ExposureCheck />
        </div>
      </main>
      <Footer />
    </div>
  )
}
