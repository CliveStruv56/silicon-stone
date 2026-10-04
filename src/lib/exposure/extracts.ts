/**
 * Verbatim extracts the Exposure Check shows, from the pinned rule pack corpus.
 *
 * Each is a contiguous run of the consolidated text, with no ellipses and no
 * tidied punctuation. `extracts.test.ts` string-matches every one against the
 * corpus through `verifyCitation`, so a pack that changes the wording fails the
 * build rather than leaving a misquotation on screen.
 */
export const EXTRACTS = {
  'article-2-1-a': {
    article: '2',
    citation: 'Article 2(1)(a)',
    text: 'providers placing on the market or putting into service AI systems or placing on the market general-purpose AI models in the Union, irrespective of whether those providers are established or located within the Union or in a third country',
  },
  'article-2-1-c': {
    article: '2',
    citation: 'Article 2(1)(c)',
    text: 'providers and deployers of AI systems that have their place of establishment or are located in a third country, where the output produced by the AI system is used in the Union',
  },
  'article-4-1': {
    article: '4',
    citation: 'Article 4(1)',
    text: 'Providers and deployers of AI systems shall take measures to support the development of AI literacy of their staff and other persons dealing with the operation and use of AI systems on their behalf',
  },
  'article-22-1': {
    article: '22',
    citation: 'Article 22(1)',
    text: 'Prior to making their high-risk AI systems available on the Union market, providers established in third countries shall, by written mandate, appoint an authorised representative which is established in the Union.',
  },
} as const

export type ExtractId = keyof typeof EXTRACTS
