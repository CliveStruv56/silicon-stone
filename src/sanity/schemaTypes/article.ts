import { defineType, defineField, defineArrayMember } from 'sanity'
import { DocumentTextIcon } from '@sanity/icons'
import { slugify } from '@/lib/utils'
import { parseYouTubeId } from '@/lib/youtube'
import { badgeLabel } from '@/lib/content-types'
import { COVERAGE_PLACEMENTS } from '@/lib/advisory/coverage-placement'
import { ClaimCheckInput } from '../components/ClaimCheckInput'
import { FactCheckReportInput } from '../components/FactCheckReportInput'
import {
  CLAIM_VERDICT_LABELS,
  OVERALL_VERDICT_LABELS,
  SOURCE_BASIS_LABELS,
  STANDING_LINE,
  claimVerdictLabel,
  optionList,
} from '@/lib/fact-check-labels'
import { ImagePromptsInput } from '../components/ImagePromptsInput'
import { CitationsInput } from '../components/CitationsInput'

export const article = defineType({
  name: 'article',
  title: 'Article',
  type: 'document',
  icon: DocumentTextIcon,
  groups: [
    { name: 'content', title: 'Content', default: true },
    { name: 'factCheck', title: 'Fact Check' },
    // Internal lineage. Nothing in this group is projected by any public
    // query — every article query in src/sanity/lib/queries.ts lists its
    // fields explicitly, and the only `...` spreads are inside body[] blocks.
    { name: 'provenance', title: 'Provenance (internal)' },
  ],
  fields: [
    defineField({
      group: 'content',
      name: 'title',
      title: 'Title',
      type: 'string',
      validation: (rule) => rule.required(),
    }),
    defineField({
      group: 'content',
      name: 'slug',
      title: 'Slug',
      type: 'slug',
      options: {
        source: 'title',
        maxLength: 64,
        // Word-boundary truncation so manual Studio slugs match the pipeline's.
        slugify: (input) => slugify(input, 64),
      },
      validation: (rule) => rule.required(),
    }),
    defineField({
      group: 'content',
      name: 'author',
      title: 'Author',
      type: 'reference',
      to: [{ type: 'author' }],
    }),
    defineField({
      group: 'content',
      name: 'mainImage',
      title: 'Main Image',
      type: 'image',
      options: {
        hotspot: true,
      },
      fields: [
        defineField({
          name: 'alt',
          type: 'string',
          title: 'Alternative Text',
          validation: (rule) => rule.required(),
        }),
      ],
    }),
    defineField({
      group: 'content',
      name: 'video',
      title: 'YouTube video',
      description:
        'Optional. Shown above the article body, for any article type. Nothing is loaded from YouTube until the reader presses play, and a plain "Watch on YouTube" link is always shown. The fields below feed the page\'s VideoObject structured data.',
      type: 'object',
      fields: [
        defineField({
          name: 'url',
          title: 'YouTube URL',
          description: 'A youtube.com or youtu.be link to the video, for example https://www.youtube.com/watch?v=abcdefghijk',
          type: 'url',
          validation: (rule) =>
            rule.custom((value) => {
              if (!value) return true
              return parseYouTubeId(value) ? true : 'Not a YouTube video link (watch, youtu.be, shorts, live or embed).'
            }),
        }),
        defineField({
          name: 'title',
          title: 'Video title',
          description: 'Leave blank to use the article title.',
          type: 'string',
        }),
        defineField({
          name: 'description',
          title: 'Video description',
          description: 'One or two sentences for search engines. Leave blank to use the article summary.',
          type: 'text',
          rows: 2,
        }),
        defineField({
          name: 'uploadedAt',
          title: 'Uploaded on YouTube',
          description:
            'Required when a video is attached: the date it went up on YouTube. Search engines are told this date, so it is never guessed from the article date.',
          type: 'datetime',
          validation: (rule) =>
            rule.custom((value, context) => {
              const url = (context.parent as { url?: string } | undefined)?.url
              return url && !value ? 'Say when the video was uploaded to YouTube.' : true
            }),
        }),
        defineField({
          name: 'durationSeconds',
          title: 'Length (seconds)',
          description: 'Optional, for example 245 for 4:05.',
          type: 'number',
          validation: (rule) => rule.integer().min(1),
        }),
      ],
    }),
    defineField({
      group: 'content',
      name: 'imagePrompts',
      title: 'Image generation prompts',
      description:
        'AI-suggested prompts describing what the main image should depict. Click "Suggest two prompts" to generate two options from the current article, then copy one into your image agent (which applies the house style).',
      type: 'object',
      components: { input: ImagePromptsInput },
      fields: [
        defineField({
          name: 'prompts',
          title: 'Prompts',
          type: 'array',
          of: [defineArrayMember({ type: 'text', rows: 3 })],
        }),
        defineField({ name: 'generatedAt', title: 'Generated At', type: 'datetime', readOnly: true }),
        defineField({ name: 'model', title: 'Model', type: 'string', readOnly: true }),
      ],
    }),
    defineField({
      group: 'content',
      name: 'categories',
      title: 'Categories',
      description:
        'At least one is required. Categories are not just navigation — they decide what the end-of-article gate offers: a product upsell when one claims the topic, otherwise whatever the category asks for (see "Default end-of-article gate" on the Category). An untagged article silently falls back to a newsletter ask.',
      type: 'array',
      of: [defineArrayMember({ type: 'reference', to: [{ type: 'category' }] })],
      // Error level, so Studio disables Publish until the piece is tagged.
      // Four published articles were found untagged on 2026-08-15, each closing
      // on a second email ask instead of the product or advisory gate.
      validation: (rule) =>
        rule.required().min(1).error('Tag the article — this drives the end-of-article gate, not just navigation.'),
    }),
    defineField({
      group: 'content',
      name: 'personas',
      title: 'Target Personas',
      description: 'Which decision-makers is this most relevant for?',
      type: 'array',
      of: [defineArrayMember({ type: 'string' })],
      options: {
        list: [
          { title: 'Compliance Clara (Legal/Compliance)', value: 'clara' },
          { title: 'Industrial Ian (Operations/Supply Chain)', value: 'ian' },
          { title: 'Sovereign Sofia (Policy/Analysis)', value: 'sofia' },
          { title: 'Global Citizen (General Public)', value: 'citizen' },
          { title: 'Transatlantic Troy (Founder/CEO, US–EU Market Entry)', value: 'troy' },
        ],
      },
    }),
    defineField({
      group: 'content',
      name: 'contentType',
      title: 'Content Type',
      type: 'string',
      options: {
        list: [
          { title: 'Signal (Breaking Analysis)', value: 'signal' },
          { title: 'Deep Dive (Long-form)', value: 'deepdive' },
          { title: 'Practical Move (Friday action piece)', value: 'guide' },
          { title: 'YouTube Script', value: 'youtube' },
        ],
        layout: 'radio',
      },
      initialValue: 'signal',
    }),
    // === INTELLIGENCE PORTAL FIELDS ===
    defineField({
      group: 'content',
      name: 'intelligenceTier',
      title: 'Intelligence Tier',
      description: 'Reading speed tier for tiered content experience',
      type: 'string',
      options: {
        list: [
          { title: 'Pulse (30s scan)', value: 'pulse' },
          { title: 'Briefing (5min read)', value: 'briefing' },
          { title: 'Audit (deep analysis)', value: 'audit' },
        ],
        layout: 'radio',
      },
    }),
    defineField({
      group: 'content',
      name: 'impactScore',
      title: 'Impact Score',
      description: 'Significance rating 1-10 for urgency display',
      type: 'number',
      validation: (rule) => rule.min(1).max(10),
    }),
    defineField({
      group: 'content',
      name: 'stoneTruth',
      title: 'Stone Truth',
      description: 'One-sentence "bottom line" summary (max 160 chars)',
      type: 'text',
      rows: 2,
      validation: (rule) => rule.max(160).warning('Keep Stone Truth under 160 characters'),
    }),
    defineField({
      group: 'content',
      name: 'methodologyPillars',
      title: 'Methodology Audit (3×2 matrix cells)',
      description:
        'Cells of the 3×2 Forensic Technopolitics matrix that this piece ' +
        'visibly applies. Pulses usually use 1 cell; Briefings 2–4 cells; ' +
        'Audits are eligible for all 6 but should only claim cells the body actually uses.',
      type: 'array',
      of: [defineArrayMember({ type: 'string' })],
      options: {
        list: [
          { title: 'Supply Chain × Scenario Modelling', value: 'supply-chain-scenario-modelling' },
          { title: 'Supply Chain × Long-Memory Filter', value: 'supply-chain-long-memory-filter' },
          { title: 'Policy × Scenario Modelling',       value: 'policy-scenario-modelling'       },
          { title: 'Policy × Long-Memory Filter',       value: 'policy-long-memory-filter'       },
          { title: 'Talent × Scenario Modelling',       value: 'talent-scenario-modelling'       },
          { title: 'Talent × Long-Memory Filter',       value: 'talent-long-memory-filter'       },
        ],
      },
      validation: (rule) => rule.max(6),
    }),
    defineField({
      group: 'content',
      name: 'actionableInsights',
      title: 'What to do next',
      description: 'Key takeaways for decision-makers (3-5 bullets)',
      type: 'array',
      of: [defineArrayMember({ type: 'text' })],
    }),
    defineField({
      group: 'content',
      name: 'gate',
      title: 'End-of-article gate',
      description:
        'The conversion surface shown after the article body (P3-1). The body is never blocked — this only appends below it. ' +
        'Auto = commerce upsell if a product maps to this topic, otherwise the newsletter. Choose a specific mode to override.',
      type: 'object',
      options: { collapsible: true, collapsed: true },
      fields: [
        defineField({
          name: 'mode',
          title: 'Mode',
          type: 'string',
          options: {
            list: [
              { title: 'Auto (product upsell if mapped, else newsletter)', value: 'auto' },
              { title: 'Newsletter / email capture', value: 'email' },
              { title: 'Commerce (product upsell / unlock)', value: 'commerce' },
              { title: 'Lead (book a call)', value: 'lead' },
              { title: 'None', value: 'none' },
            ],
            layout: 'radio',
          },
          initialValue: 'auto',
        }),
        defineField({
          name: 'product',
          title: 'Product (commerce mode)',
          description: 'Overrides the automatic topic → product mapping. Leave blank to auto-resolve from categories.',
          type: 'reference',
          to: [{ type: 'product' }],
          hidden: ({ parent }) => parent?.mode !== 'commerce' && parent?.mode !== 'auto',
        }),
        defineField({
          name: 'href',
          title: 'Link target (lead mode)',
          description: 'Where the "book a call" CTA points. Defaults to /advisory#contact.',
          type: 'string',
          hidden: ({ parent }) => parent?.mode !== 'lead',
        }),
        defineField({
          name: 'headline',
          title: 'Headline override',
          description: 'Optional. Overrides the default headline for the chosen mode.',
          type: 'string',
        }),
        defineField({
          name: 'body',
          title: 'Body override',
          description: 'Optional. Overrides the default supporting copy for the chosen mode.',
          type: 'text',
          rows: 2,
        }),
        defineField({
          name: 'ctaLabel',
          title: 'CTA label override',
          type: 'string',
        }),
      ],
    }),
    defineField({
      group: 'content',
      name: 'inReadCapture',
      title: 'In-read newsletter capture',
      description:
        'Show the Atlantic Drift email capture partway through the article, after the reader has scrolled past the value (P3-2). ' +
        'Never an entry wall; suppressed per-device once dismissed or subscribed. On by default.',
      type: 'boolean',
      initialValue: true,
    }),
    defineField({
      group: 'content',
      name: 'relatedArticles',
      title: 'Related Articles',
      description:
        'Precomputed semantic neighbours. Updated by the vectorize webhook so public article renders do not call embedding/search providers.',
      type: 'array',
      of: [defineArrayMember({ type: 'reference', to: [{ type: 'article' }] })],
      validation: (rule) => rule.max(3),
    }),
    defineField({
      group: 'content',
      name: 'appearsUnder',
      title: 'Show under offerings',
      description:
        'Places this article in the "Further reading on this topic" strip at the foot of the ticked module or engagement pages. Newest first; the excerpt is the line shown under the title.',
      type: 'array',
      of: [defineArrayMember({ type: 'string' })],
      // Derived from the offering catalogue, never typed here — see
      // `coverage-placement.ts` for why.
      options: { list: COVERAGE_PLACEMENTS.map(p => ({ value: p.value, title: p.title })), layout: 'grid' },
      validation: (rule) => rule.unique(),
    }),
    defineField({
      group: 'content',
      name: 'publishedAt',
      title: 'Published At',
      type: 'datetime',
    }),
    defineField({
      group: 'content',
      name: 'updatedAt',
      title: 'Updated At',
      description:
        'Set this only when you materially revise a piece after publishing. Shows a visible "Updated" date and feeds dateModified in structured data. Leave blank for the original publication and for minor/SEO-only tweaks.',
      type: 'datetime',
    }),
    defineField({
      group: 'content',
      name: 'corrections',
      title: 'Corrections',
      description:
        'Add an entry here whenever a published fact is corrected. The newest note shows in italics under the headline with its date, older ones sit in a "Correction history" list, the article appears on /corrections, and the date feeds dateModified in structured data. Never delete an entry: the history is the point.',
      type: 'array',
      of: [
        defineArrayMember({
          type: 'object',
          name: 'correction',
          title: 'Correction',
          fields: [
            defineField({
              name: 'date',
              title: 'Date of correction',
              type: 'datetime',
              initialValue: () => new Date().toISOString(),
              validation: (rule) => rule.required(),
            }),
            defineField({
              name: 'note',
              title: 'Correction note',
              description:
                'Reader-facing, one or two plain sentences: what was wrong and what it now says. Shown in italics under the headline.',
              type: 'text',
              rows: 3,
              validation: (rule) => rule.required().max(400).warning('Keep the note to one or two sentences'),
            }),
            defineField({
              name: 'summary',
              title: 'What changed (optional)',
              description: 'Optional short line for the Correction history list, e.g. "Figure in paragraph 4".',
              type: 'string',
              validation: (rule) => rule.max(160),
            }),
          ],
          preview: {
            select: { title: 'note', subtitle: 'date' },
          },
        }),
      ],
    }),
    defineField({
      group: 'content',
      name: 'excerpt',
      title: 'Excerpt',
      description: 'Short summary for cards and SEO (max 200 characters)',
      type: 'text',
      rows: 3,
      validation: (rule) => rule.max(200).warning('Keep excerpts under 200 characters'),
    }),
    defineField({
      group: 'content',
      name: 'body',
      title: 'Body',
      type: 'array',
      of: [
        defineArrayMember({
          type: 'block',
          marks: {
            decorators: [
              { title: 'Strong', value: 'strong' },
              { title: 'Emphasis', value: 'em' },
              { title: 'Code', value: 'code' },
            ],
            annotations: [
              {
                name: 'glossaryTerm',
                type: 'object',
                title: 'Glossary term',
                fields: [
                  defineField({
                    name: 'term',
                    title: 'Term',
                    type: 'reference',
                    to: [{ type: 'glossaryTerm' }],
                    options: { disableNew: true },
                    validation: (rule) => rule.required(),
                  }),
                ],
              },
              {
                name: 'link',
                type: 'object',
                title: 'Link',
                fields: [
                  defineField({
                    name: 'href',
                    type: 'url',
                    title: 'URL',
                    validation: (rule) =>
                      rule.uri({
                        scheme: ['http', 'https', 'mailto'],
                      }),
                  }),
                  defineField({
                    name: 'openInNewTab',
                    type: 'boolean',
                    title: 'Open in new tab',
                    initialValue: false,
                  }),
                ],
              },
            ],
          },
        }),
        defineArrayMember({
          type: 'image',
          options: { hotspot: true },
          fields: [
            defineField({
              name: 'alt',
              type: 'string',
              title: 'Alternative Text',
              validation: (rule) => rule.required(),
            }),
            defineField({
              name: 'caption',
              type: 'string',
              title: 'Caption',
            }),
          ],
        }),
      ],
    }),
    defineField({
      group: 'content',
      name: 'citations',
      title: 'Sources / Citations',
      description:
        'Primary sources cited in this piece. Renders as the "Sources" list and ' +
        'feeds Article structured data (schema.org citation). Prefer primary ' +
        'sources — official filings, regulators, named reporting. Authored by ' +
        'hand: where the draft came from research, "Add from research" below ' +
        'brings the candidates in for you to keep or delete.',
      type: 'array',
      components: { input: CitationsInput },
      of: [
        defineArrayMember({
          type: 'object',
          name: 'citation',
          fields: [
            defineField({
              name: 'title',
              title: 'Title',
              type: 'string',
              validation: (rule) => rule.required(),
            }),
            defineField({
              name: 'url',
              title: 'URL',
              type: 'url',
              validation: (rule) =>
                rule.required().uri({ scheme: ['http', 'https'] }),
            }),
            defineField({
              name: 'publisher',
              title: 'Publisher',
              description: 'e.g. European Commission, Reuters, FT',
              type: 'string',
            }),
          ],
          preview: { select: { title: 'title', subtitle: 'url' } },
        }),
      ],
    }),
    /* ===================== internal lineage =====================
     * Added in the knowledge system's canonical foundation wave. All optional,
     * all internal, none projected by a public query.
     *
     * The split between references and snapshots is the point of this block.
     * References answer "what does this article relate to *now*" and follow
     * their targets as those are edited, superseded or rejected. Snapshots
     * answer "what was actually used at generation time" and must never move,
     * because that is the question a fact-check or a correction asks. Keeping
     * only references would quietly rewrite history; keeping only snapshots
     * would orphan the article from the knowledge graph. */

    defineField({
      group: 'provenance',
      name: 'researchRun',
      title: 'Research Run',
      description:
        'The investigation this article came out of. Internal — never published.',
      type: 'reference',
      to: [{ type: 'researchRun' }],
    }),
    defineField({
      group: 'provenance',
      name: 'knowledgeItems',
      title: 'Knowledge Items',
      description:
        'Derived thinking this article was built from — an outline, a set of observations. Internal — never published.',
      type: 'array',
      of: [defineArrayMember({ type: 'reference', to: [{ type: 'knowledgeItem' }] })],
    }),
    defineField({
      group: 'provenance',
      name: 'knowledgeSources',
      title: 'Canonical Sources',
      description:
        'The evidence records behind this article. Distinct from the public "Sources / Citations" list above, which is what the reader sees and stays authored by hand. Internal — never published.',
      type: 'array',
      of: [defineArrayMember({ type: 'reference', to: [{ type: 'knowledgeSource' }] })],
    }),
    defineField({
      group: 'provenance',
      name: 'priorCoverage',
      title: 'Prior Coverage',
      description:
        'Earlier articles the prior-coverage retrieval surfaced while drafting this one. Internal — never published.',
      type: 'array',
      of: [defineArrayMember({ type: 'reference', to: [{ type: 'article' }] })],
    }),
    defineField({
      group: 'provenance',
      name: 'citationSnapshots',
      title: 'Citation Snapshots',
      description:
        'What was cited at generation time, recorded as it stood then. A snapshot does not follow its source: if the source is later corrected or superseded, this still says what this article was actually written from. Internal — never published.',
      type: 'array',
      readOnly: true,
      of: [
        defineArrayMember({
          type: 'object',
          name: 'citationSnapshot',
          fields: [
            defineField({ name: 'title', title: 'Title', type: 'string' }),
            defineField({ name: 'url', title: 'URL', type: 'url' }),
            defineField({ name: 'publisher', title: 'Publisher', type: 'string' }),
            defineField({
              name: 'publishedDate',
              title: 'Publication Date',
              description: 'A string, not a date — upstream often gives only a year, or nothing.',
              type: 'string',
            }),
            defineField({
              name: 'locator',
              title: 'Locator',
              description: 'Page, section or Article, where the citation points at part of a document.',
              type: 'string',
            }),
            defineField({
              name: 'source',
              title: 'Canonical Source',
              description: 'The knowledgeSource this citation resolved to, where it resolved to one.',
              type: 'reference',
              to: [{ type: 'knowledgeSource' }],
            }),
          ],
          preview: { select: { title: 'title', subtitle: 'url' } },
        }),
      ],
    }),
    defineField({
      group: 'provenance',
      name: 'generationSnapshot',
      title: 'Generation Snapshot',
      description:
        'What was in force when this article was generated — models, rule versions, and the retrieval record IDs actually used. Written by the pipeline so a draft can be explained later rather than re-guessed. Internal — never published.',
      type: 'object',
      readOnly: true,
      options: { collapsible: true, collapsed: true },
      fields: [
        defineField({ name: 'generatedAt', title: 'Generated At', type: 'datetime' }),
        defineField({ name: 'model', title: 'Drafting Model', type: 'string' }),
        defineField({ name: 'embeddingModel', title: 'Embedding Model', type: 'string' }),
        defineField({ name: 'rulesVersion', title: 'Rules / Prompt Version', type: 'string' }),
        defineField({ name: 'rulePackVersion', title: 'Rule Pack Version', type: 'string' }),
        defineField({
          name: 'retrievalRecordIds',
          title: 'Retrieval Record IDs',
          description: 'The IDs each retrieval lane returned, in the order they were given to the model.',
          type: 'array',
          of: [defineArrayMember({ type: 'string' })],
        }),
        defineField({ name: 'notes', title: 'Notes', type: 'text', rows: 3 }),
      ],
    }),

    defineField({
      group: 'content',
      name: 'seo',
      title: 'SEO',
      type: 'object',
      fields: [
        defineField({
          name: 'metaTitle',
          title: 'Meta Title',
          type: 'string',
          description: 'Override the default title for search engines',
        }),
        defineField({
          name: 'metaDescription',
          title: 'Meta Description',
          type: 'text',
          rows: 3,
          validation: (rule) => rule.max(160).warning('Keep meta descriptions under 160 characters'),
        }),
      ],
    }),
    defineField({
      group: 'content',
      name: 'source',
      title: 'Source',
      description: 'How this article entered the system.',
      type: 'string',
      options: {
        list: [
          { title: 'AI-Generated', value: 'generated' },
          { title: 'Imported & Reworked', value: 'imported' },
          { title: 'Manual', value: 'manual' },
        ],
      },
    }),
    defineField({
      group: 'content',
      name: 'sourceMaterial',
      title: 'Original Source Material',
      description:
        'Original text an imported article was reworked from. Reference only — never published.',
      type: 'text',
      rows: 12,
    }),
    defineField({
      group: 'content',
      name: 'voiceEditNotes',
      title: 'Voice Edit Notes',
      description:
        'Auto-generated by the Pass-3 voice edit: AI tells removed, house-style corrections, and the list of [AUTHOR: …] specifics still needed. Resolve every [AUTHOR: …] placeholder in the body before publishing. Editorial reference — never published.',
      type: 'text',
      rows: 12,
      readOnly: true,
    }),
    defineField({
      group: 'factCheck',
      name: 'quotationAudit',
      title: 'Quotation Audit',
      description:
        'Every statutory quotation in the body, string-matched against the verbatim ' +
        'legal text the drafting model was given. UNMATCHED means the quotation is not ' +
        'in that text — it was invented, recalled from memory, or taken from a provision ' +
        'the retrieval did not return; check it against the primary source before ' +
        'publishing. UNCOVERED means no statutory text was retrieved for this draft, so ' +
        'the quotation could not be checked at all. Advisory: exact matching cannot ' +
        'always tell an elided or bracketed quotation from a fabricated one.',
      type: 'text',
      rows: 10,
      readOnly: true,
    }),
    defineField({
      group: 'factCheck',
      name: 'publishAudit',
      title: 'Publish Audit',
      description:
        'What the pre-publish checks said about this article AFTER it went live, ' +
        'run server-side by the publish webhook. The dialog in Studio runs in the ' +
        'browser, so anything that publishes another way — a script, the CLI, the ' +
        'Sanity dashboard, an MCP with a write token — never meets it. This is the ' +
        'backstop that does. Empty is the normal state: it is only written when ' +
        'something is wrong, and it clears itself once fixed and republished.',
      type: 'text',
      rows: 6,
      readOnly: true,
    }),
    defineField({
      group: 'factCheck',
      name: 'factCheck',
      title: 'Fact Check (automated second opinion)',
      description:
        'Flags from the "Run fact-check" document action. ' + STANDING_LINE +
        ' Advisory only: it never changes the article or the Sources list, and never blocks publishing.',
      type: 'object',
      options: { collapsible: true, collapsed: false },
      components: { input: FactCheckReportInput },
      fields: [
        defineField({
          name: 'status',
          title: 'Status',
          type: 'string',
          readOnly: true,
          options: {
            list: [
              { title: 'Running', value: 'running' },
              { title: 'Completed', value: 'completed' },
              { title: 'Failed', value: 'failed' },
            ],
          },
        }),
        defineField({ name: 'requestedAt', title: 'Requested At', type: 'datetime', readOnly: true }),
        defineField({ name: 'completedAt', title: 'Completed At', type: 'datetime', readOnly: true }),
        defineField({
          name: 'model',
          title: 'Model',
          description: 'Claude model that produced this report.',
          type: 'string',
          readOnly: true,
        }),
        defineField({ name: 'error', title: 'Error', type: 'text', rows: 2, readOnly: true }),
        defineField({
          name: 'overallVerdict',
          title: 'Overall (the tool’s view)',
          type: 'string',
          readOnly: true,
          // Labels only: the stored values are unchanged, so old reports read the same.
          options: { list: optionList(OVERALL_VERDICT_LABELS) },
        }),
        defineField({ name: 'summary', title: 'Summary (the tool’s)', type: 'text', rows: 4, readOnly: true }),
        defineField({
          name: 'counts',
          title: 'Counts (the tool’s verdicts)',
          type: 'object',
          readOnly: true,
          fields: [
            defineField({ name: 'total', title: 'Claims looked at', type: 'number' }),
            defineField({ name: 'accurate', title: CLAIM_VERDICT_LABELS.accurate, type: 'number' }),
            defineField({ name: 'inaccurate', title: CLAIM_VERDICT_LABELS.inaccurate, type: 'number' }),
            defineField({ name: 'outdated', title: CLAIM_VERDICT_LABELS.outdated, type: 'number' }),
            defineField({ name: 'needsContext', title: CLAIM_VERDICT_LABELS['needs-context'], type: 'number' }),
            defineField({ name: 'unverifiable', title: CLAIM_VERDICT_LABELS.unverifiable, type: 'number' }),
          ],
        }),
        defineField({
          name: 'claims',
          title: 'Claims',
          type: 'array',
          of: [
            defineArrayMember({
              type: 'object',
              name: 'claimCheck',
              components: { input: ClaimCheckInput },
              fields: [
                defineField({ name: 'claim', title: 'Claim', type: 'text', rows: 2, readOnly: true }),
                defineField({
                  name: 'locationHint',
                  title: 'Location Hint',
                  description: 'Verbatim fragment from the body — search for it to find the claim.',
                  type: 'string',
                  readOnly: true,
                }),
                defineField({
                  name: 'originalText',
                  title: 'Original Text',
                  description:
                    'The exact passage from the article this claim came from, so you can find it in the body.',
                  type: 'text',
                  rows: 3,
                  readOnly: true,
                }),
                defineField({
                  name: 'verdict',
                  title: 'Tool’s verdict',
                  type: 'string',
                  readOnly: true,
                  // Labels only (6 December 2026): the tool's opinion, never a finding.
                  options: { list: optionList(CLAIM_VERDICT_LABELS) },
                }),
                defineField({
                  name: 'confidence',
                  title: 'Tool’s confidence',
                  type: 'string',
                  readOnly: true,
                  options: { list: ['high', 'medium', 'low'] },
                }),
                defineField({
                  // Added 6 December 2026; older reports do not have it.
                  name: 'sourceBasis',
                  title: 'Kind of source the verdict rests on',
                  description:
                    'What the tool says its verdict rests on. Only a primary source can support "possibly inaccurate" ' +
                    'or "possibly out of date"; anything less is held back to "could not confirm".',
                  type: 'string',
                  readOnly: true,
                  options: { list: optionList(SOURCE_BASIS_LABELS) },
                }),
                defineField({
                  name: 'heldBackFrom',
                  title: 'Tool’s first reading, held back (no primary source)',
                  description:
                    'The verdict the tool reached before it was held back because it had no primary source for it.',
                  type: 'string',
                  readOnly: true,
                  hidden: ({ value }) => !value,
                  options: { list: optionList(CLAIM_VERDICT_LABELS) },
                }),
                defineField({ name: 'evidence', title: 'Tool’s reasoning', type: 'text', rows: 3, readOnly: true }),
                defineField({
                  name: 'issue',
                  title: 'What the tool thinks is wrong (reviewer note, not article text)',
                  description:
                    'A note for the fact-checker. It is not wording for the article and must not be pasted into it.',
                  type: 'text',
                  rows: 3,
                  readOnly: true,
                  hidden: ({ value }) => !value,
                }),
                defineField({
                  // Written by the fact-check run instead of the Sources list,
                  // which it no longer touches (Clive, 24 Nov 2026). Read-only,
                  // with no add button: an editor who wants one types it into
                  // Sources / Citations after checking it.
                  name: 'suggestedSources',
                  title: 'Checker-suggested sources (not on the Sources list)',
                  description:
                    'Sources the checker proposed for this claim, taken from the search results it was given. ' +
                    'Nobody has checked them and readers do not see them. To cite one, open it, confirm it ' +
                    'supports the sentence, then add it to Sources / Citations yourself.',
                  type: 'array',
                  readOnly: true,
                  of: [
                    defineArrayMember({
                      type: 'object',
                      name: 'suggestedSource',
                      fields: [
                        defineField({ name: 'title', title: 'Title', type: 'string' }),
                        defineField({ name: 'url', title: 'URL', type: 'url' }),
                        defineField({ name: 'publisher', title: 'Publisher', type: 'string' }),
                      ],
                      preview: { select: { title: 'title', subtitle: 'url' } },
                    }),
                  ],
                }),
                defineField({
                  name: 'sourceUrls',
                  title: 'Sources the tool relied on',
                  type: 'array',
                  readOnly: true,
                  of: [defineArrayMember({ type: 'url' })],
                }),
                defineField({
                  name: 'suggestedRevision',
                  title: 'Older reports only: the tool’s suggested wording (not for publication)',
                  description:
                    'Reports before 6 December 2026 held proposed wording; new ones hold only a reviewer note. ' +
                    'Studio cannot insert this into the article. Do not paste it: have the flag ruled on, then write your own sentence.',
                  type: 'text',
                  rows: 3,
                  readOnly: true,
                  hidden: ({ value }) => !value,
                }),
                defineField({
                  name: 'applied',
                  title: 'Older reports only: tool wording was inserted into the body',
                  description:
                    'Set by the retired "Insert into article" button; nothing sets it now. It does not mean the flag was dealt with: ' +
                    'the tool’s wording went into the body and nobody has ruled on it.',
                  type: 'boolean',
                  readOnly: true,
                  hidden: ({ value }) => !value,
                }),
              ],
              preview: {
                select: { title: 'claim', verdict: 'verdict', confidence: 'confidence', applied: 'applied' },
                prepare({ title, verdict, confidence, applied }) {
                  // No tick: "no issue found by the tool" is not a verified claim.
                  const mark = verdict === 'accurate' ? '○' : '⚑'
                  const status = applied
                    ? ' · tool wording was inserted (older report), not ruled on'
                    : confidence ? ` · ${confidence} confidence` : ''
                  return {
                    title: `${mark} ${title ?? ''}`,
                    subtitle: `${claimVerdictLabel(verdict)}${status}`,
                  }
                },
              },
            }),
          ],
        }),
      ],
    }),
  ],
  preview: {
    select: {
      title: 'title',
      author: 'author.name',
      media: 'mainImage',
      contentType: 'contentType',
      intelligenceTier: 'intelligenceTier',
      impactScore: 'impactScore',
    },
    prepare(selection) {
      const { title, author, media, contentType, intelligenceTier, impactScore } = selection
      const typeLabel = contentType === 'youtube' ? 'YouTube' : badgeLabel(contentType)
      const tierLabel = intelligenceTier ? ` [${intelligenceTier.toUpperCase()}]` : ''
      const scoreLabel = impactScore ? ` Impact: ${impactScore}/10` : ''
      return {
        title,
        subtitle: `${typeLabel}${tierLabel}${scoreLabel} ${author ? `by ${author}` : ''}`,
        media,
      }
    },
  },
  orderings: [
    {
      title: 'Published Date, Newest',
      name: 'publishedAtDesc',
      by: [{ field: 'publishedAt', direction: 'desc' }],
    },
  ],
})
