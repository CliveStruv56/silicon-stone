import type { Metadata } from 'next'
import Link from 'next/link'
import { KEPT_ANSWERS_DAYS } from '@/lib/working-map/content/page-copy'

import { Header, Footer } from '@/components/layout'
import { Badge } from '@/components/ui/badge'

/**
 * The one place this page's date is set. Move it only when Clive has approved
 * the changed wording.
 */
const LAST_UPDATED = 'December 2026'

export const metadata: Metadata = {
  title: 'Privacy Policy | Silicon and Stone',
  description: 'How Silicon and Stone handles your data. GDPR-compliant privacy practices.',
  alternates: { canonical: '/privacy' },
}

export default function PrivacyPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <Header />

      <main className="flex-1">
        <section className="bg-slate-deep border-b border-border-subtle">
          <div className="mx-auto max-w-7xl px-6 py-12 lg:px-8 lg:py-16">
            <Badge variant="outline" className="mb-4 border-text-muted text-text-muted">
              Legal
            </Badge>
            <h1 className="text-4xl font-bold text-text-primary sm:text-5xl mb-4">
              Privacy Policy
            </h1>
            <p className="text-text-muted">Last updated: {LAST_UPDATED}</p>
          </div>
        </section>

        <section className="mx-auto max-w-3xl px-6 py-10 lg:px-8 lg:py-12">
          <div className="prose dark:prose-invert prose-sm max-w-none space-y-8">

            <div>
              <h2 className="text-xl font-semibold text-text-primary mb-3">Who We Are</h2>
              <p className="text-text-muted leading-relaxed">
                Silicon and Stone is an independent analysis and advisory service focused on
                technology policy, AI regulation, semiconductor supply chains, and digital
                sovereignty. We are based in Orkney, Scotland, United Kingdom.
              </p>
            </div>

            <div>
              <h2 className="text-xl font-semibold text-text-primary mb-3">What Data We Collect</h2>
              <p className="text-text-muted leading-relaxed mb-3">We collect only what is necessary to provide our services:</p>
              <ul className="space-y-2 text-text-muted">
                <li className="flex items-start gap-2">
                  <span className="text-stone-teal mt-1">-</span>
                  <span><strong className="text-text-primary">Newsletter subscribers:</strong> Email address, and optionally your name. Stored in Standfirst, our email system, with a record of when and how you consented, including your IP address and browser details.</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-stone-teal mt-1">-</span>
                  <span><strong className="text-text-primary">Contact form enquiries:</strong> Name, email, company (optional), area of interest, and your message. Stored in Standfirst, our email system, with your IP address and browser details, and sent to us by email through Resend.</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-stone-teal mt-1">-</span>
                  <span><strong className="text-text-primary">Digital product purchases:</strong> Transaction data is processed by our payment provider (Lemon Squeezy). We do not store payment card details.</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-stone-teal mt-1">-</span>
                  <span><strong className="text-text-primary">Website analytics:</strong> We use privacy-friendly analytics that do not track individual users or use cookies for tracking purposes.</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-stone-teal mt-1">-</span>
                  <span><strong className="text-text-primary">Compliance Checker assessments:</strong> The interactive tools at <Link href="/tools" className="text-silicon-amber-strong hover:underline">/tools</Link> can be used without giving us your name or email address. If you ask the AI Act Compliance Checker for a written report, we store the email address you give us, the report it generated, and a record of the consent wording you were shown. Your answers describe an AI system in your organisation, so treat them as commercially sensitive: we hold reports for 30 days and consent records for two years, we do not add the address to any mailing list unless you separately tick to say so, and we do not share either with anyone.</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-stone-teal mt-1">-</span>
                  <span><strong className="text-text-primary">Site search:</strong> When you search, the words are matched against our content, which is held at Sanity. The words are also sent to OpenAI, which converts them into a numerical form that captures their meaning. Only that numerical form, never the words, is compared with our search index at Pinecone to suggest related pages. Searches shorter than three characters, or containing an @ or a run of six or more digits, are not sent to OpenAI. A search repeated within a day may be answered from our cache without being sent again.</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-stone-teal mt-1">-</span>
                  <span><strong className="text-text-primary">Search logging:</strong> If a search finds nothing and stays on screen for three seconds, we keep the words searched for, how often they were searched, and the date last searched, so we can see what the site is missing. Searches containing an @ or a run of six or more digits are not kept. Nothing we keep links a search to you. Of what we keep from searches, the only thing tied to your connection is a short-lived counter, keyed on your IP address and normally deleted within about 20 minutes, that limits how often related pages can be requested.</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-stone-teal mt-1">-</span>
                  <span><strong className="text-text-primary">Assessments in progress:</strong> The AI Act Compliance Checker keeps your answers on our server against an anonymous identifier held in a cookie, so a refresh does not lose them. They are deleted 24 hours after you last open or use the Checker, and are not linked to you. The Working Map Starter keeps your answers in your own browser only, so a refresh does not lose them. They are not sent to us. If you make no change to them for {KEPT_ANSWERS_DAYS} days, the tool removes them the next time you open it, before it shows any of them. Your browser may also remove them sooner. To clear them sooner, use “Clear my answers” on the opening screen, or “Clear my answers and start again” on the result screen. Clearing this site’s data in your browser settings also removes them. The Supply Chain Mapper, Scenario Modeler and Policy Stress-Test do not save your answers, so a refresh clears them.</span>
                </li>
              </ul>
            </div>

            <div>
              <h2 className="text-xl font-semibold text-text-primary mb-3">How We Use Your Data</h2>
              <ul className="space-y-2 text-text-muted">
                <li className="flex items-start gap-2">
                  <span className="text-stone-teal mt-1">-</span>
                  <span>To send you the newsletter you subscribed to</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-stone-teal mt-1">-</span>
                  <span>To respond to your enquiries</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-stone-teal mt-1">-</span>
                  <span>To deliver digital products you have purchased</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-stone-teal mt-1">-</span>
                  <span>To generate and deliver a tool report you asked for, and to answer you about it. This is separate from the newsletter: asking for a report does not subscribe you to anything</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-stone-teal mt-1">-</span>
                  <span>To understand how our website is used (aggregate, non-personal data only)</span>
                </li>
              </ul>
              <p className="text-text-muted leading-relaxed mt-3">
                We do not sell, rent, or share your personal data with third parties for marketing purposes.
              </p>
            </div>

            <div>
              <h2 className="text-xl font-semibold text-text-primary mb-3">Third-Party Services</h2>
              <p className="text-text-muted leading-relaxed mb-3">We use the following services to operate:</p>
              <ul className="space-y-2 text-text-muted">
                <li className="flex items-start gap-2">
                  <span className="text-stone-teal mt-1">-</span>
                  <span><strong className="text-text-primary">Standfirst:</strong> Email list and newsletter management, hosted on Railway in the EU. Email is sent through Amazon Simple Email Service. Amazon&rsquo;s privacy notice is available at aws.amazon.com/privacy.</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-stone-teal mt-1">-</span>
                  <span><strong className="text-text-primary">Vercel:</strong> Website hosting. Their privacy policy is available at vercel.com/legal/privacy-policy.</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-stone-teal mt-1">-</span>
                  <span><strong className="text-text-primary">Sanity:</strong> Content management. Their privacy policy is available at sanity.io/legal/privacy.</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-stone-teal mt-1">-</span>
                  <span><strong className="text-text-primary">Resend:</strong> Sends us a copy of each contact form enquiry by email. Their privacy policy is available at resend.com/legal/privacy-policy.</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-stone-teal mt-1">-</span>
                  <span><strong className="text-text-primary">OpenAI:</strong> Turns search words into a numerical form so they can be matched by meaning. Their privacy policy is available at openai.com/policies/privacy-policy.</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-stone-teal mt-1">-</span>
                  <span><strong className="text-text-primary">Pinecone:</strong> Holds the search index that those numerical forms are compared with. Their privacy policy is available at pinecone.io/privacy.</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-stone-teal mt-1">-</span>
                  <span><strong className="text-text-primary">Upstash:</strong> Holds the list of searches that found nothing, and short-lived counters keyed on IP address, normally deleted within two hours. The counters limit how often related pages can be requested, and how often people can submit the contact, newsletter sign-up and sign-in forms, use the Compliance Checker, change browser notification settings, or use the tools our own team uses to publish and manage content. It also holds the Compliance Checker data described above and browser notification subscriptions. Their privacy policy is available at upstash.com/trust/privacy.</span>
                </li>
              </ul>
            </div>

            <div>
              <h2 className="text-xl font-semibold text-text-primary mb-3">Toolkit Professional Review Materials</h2>
              <p className="text-text-muted leading-relaxed mb-3">Professional buyers may submit selected workbook entries, company context and review questions to prepare their implementation discussion. These materials are used to prepare and deliver the review, with access restricted to Clive and the service providers needed to deliver it. Remove credentials and unnecessary personal data before submitting.</p>
              <p className="text-text-muted leading-relaxed">Booking and private file submission are not yet open. The selected providers and their privacy information will be identified before those services open. Workbooks will be deleted from the review service 30 days after the meeting. The public website and general contact form do not accept review workbooks.</p>
            </div>

            <div>
              <h2 className="text-xl font-semibold text-text-primary mb-3">Your Rights (GDPR)</h2>
              <p className="text-text-muted leading-relaxed mb-3">
                Under the UK GDPR and EU GDPR, you have the right to:
              </p>
              <ul className="space-y-2 text-text-muted">
                <li className="flex items-start gap-2"><span className="text-stone-teal mt-1">-</span><span>Access the personal data we hold about you</span></li>
                <li className="flex items-start gap-2"><span className="text-stone-teal mt-1">-</span><span>Rectify inaccurate personal data</span></li>
                <li className="flex items-start gap-2"><span className="text-stone-teal mt-1">-</span><span>Erase your personal data (&ldquo;right to be forgotten&rdquo;)</span></li>
                <li className="flex items-start gap-2"><span className="text-stone-teal mt-1">-</span><span>Restrict processing of your personal data</span></li>
                <li className="flex items-start gap-2"><span className="text-stone-teal mt-1">-</span><span>Data portability</span></li>
                <li className="flex items-start gap-2"><span className="text-stone-teal mt-1">-</span><span>Object to processing</span></li>
                <li className="flex items-start gap-2"><span className="text-stone-teal mt-1">-</span><span>Withdraw consent at any time</span></li>
              </ul>
              <p className="text-text-muted leading-relaxed mt-3">
                To exercise any of these rights, contact us at hello@siliconandstone.com.
                You can also unsubscribe from our newsletter at any time using the link in every email.
              </p>
            </div>

            <div>
              <h2 className="text-xl font-semibold text-text-primary mb-3">Cookies</h2>
              <p className="text-text-muted leading-relaxed">
                The only cookies we use are essential ones required for the website to function (such as
                authentication for the admin area). We do not use tracking cookies, advertising
                cookies, or third-party cookies for analytics.
              </p>
              <p className="text-text-muted leading-relaxed mt-3">
                The site also keeps some items in your browser’s own storage. The main ones are
                described here. Some small items are saved without you doing anything: a count of
                your visits and how far you have read in a series of articles. The count helps
                decide when we offer to add the site to your home screen. Others are saved only
                when you act. They hold display choices such as theme and text size, and prompts
                you have closed or answered. On a phone, the bottom menu notes where you were on a
                page, so you can return to it. Your Working Map Starter answers are kept the same
                way, as described above. These small items stay in your browser and are not sent
                to us.
              </p>
              <p className="text-text-muted leading-relaxed mt-3">
                So that the site can open without a connection, your browser also keeps copies of
                its files and of pages you have visited. This happens automatically. If you save
                an article to read offline, your browser keeps a copy until you remove it from
                your saved articles. Your browser may also remove it sooner. These copies stay in
                your browser and are not sent to us.
              </p>
              <p className="text-text-muted leading-relaxed mt-3">
                If you send a form while offline, such as a newsletter sign-up or a contact
                message, your browser holds it, including what you typed. When your connection
                returns, your browser sends the form to us and deletes its copy. Some browsers do
                this only while the site is open, or when you next open it. A form still waiting
                after 24 hours is never sent, and your browser discards it the next time it tries
                to send it. To remove anything described in these three paragraphs sooner, clear
                this site’s data in your browser settings.
              </p>
              <p className="text-text-muted leading-relaxed mt-3">
                Some articles carry a YouTube video. Nothing is requested from YouTube or Google
                until you press play. If you do, the video loads from YouTube&apos;s
                privacy-enhanced domain (youtube-nocookie.com) and YouTube may set cookies or
                collect data under its own policy. Each video also has a plain link to watch it on
                YouTube instead.
              </p>
            </div>

            <div>
              <h2 className="text-xl font-semibold text-text-primary mb-3">Contact</h2>
              <p className="text-text-muted leading-relaxed">
                For any questions about this privacy policy or how we handle your data,
                email us at hello@siliconandstone.com.
              </p>
            </div>

          </div>
        </section>
      </main>

      <Footer />
    </div>
  )
}
