import { describe, expect, it } from 'vitest'
import {
  extractAuthoringFurniture,
  markdownToPortableText,
  stripAuthoringPreamble,
} from './markdown-to-portable-text'
import { findScaffolding } from './article-scaffolding'

type Block = {
  _type: string
  style?: string
  listItem?: string
  markDefs?: Array<{ _type: string; _key: string; href?: string }>
  children?: Array<{ _type: string; text: string; marks: string[] }>
}

function blocks(markdown: string): Block[] {
  return markdownToPortableText(markdown) as Block[]
}

describe('markdownToPortableText — block structure', () => {
  it('parses headings at each level', () => {
    const result = blocks('# One\n## Two\n### Three')
    expect(result.map((block) => block.style)).toEqual(['h1', 'h2', 'h3'])
  })

  it('joins consecutive lines into one paragraph and splits on blank lines', () => {
    const result = blocks('line one\nline two\n\nsecond para')
    expect(result).toHaveLength(2)
    expect(result[0].children?.[0].text).toBe('line one line two')
    expect(result[1].children?.[0].text).toBe('second para')
  })

  it('accumulates multi-line blockquotes into a single blockquote block', () => {
    const result = blocks('> quoted line one\n> quoted line two\n\nafter')
    expect(result).toHaveLength(2)
    expect(result[0].style).toBe('blockquote')
    expect(result[0].children?.[0].text).toBe('quoted line one quoted line two')
  })

  it('parses bullet and numbered list items', () => {
    const result = blocks('- alpha\n* beta\n1. gamma')
    expect(result.map((block) => block.listItem)).toEqual(['bullet', 'bullet', 'number'])
  })

  it('drops horizontal rules', () => {
    const result = blocks('before\n\n---\n\nafter')
    expect(result).toHaveLength(2)
  })
})

describe('markdownToPortableText — inline marks', () => {
  it('parses bold, italic, and inline code spans', () => {
    const [block] = blocks('plain **bold** and *italic* and `code` end')
    const byText = Object.fromEntries(
      (block.children ?? []).map((child) => [child.text, child.marks])
    )
    expect(byText['bold']).toEqual(['strong'])
    expect(byText['italic']).toEqual(['em'])
    expect(byText['code']).toEqual(['code'])
  })

  it('parses safe links into markDefs-referenced spans', () => {
    const [block] = blocks('see [the source](https://example.com/report) here')
    expect(block.markDefs).toHaveLength(1)
    const def = block.markDefs![0]
    expect(def.href).toBe('https://example.com/report')
    const linkSpan = block.children?.find((child) => child.text === 'the source')
    expect(linkSpan?.marks).toEqual([def._key])
  })

  it('renders unsafe link schemes as plain text with no markDef', () => {
    const [block] = blocks('click [here](javascript:alert(1)) now')
    expect(block.markDefs).toHaveLength(0)
    const span = block.children?.find((child) => child.text === 'here')
    expect(span?.marks).toEqual([])
  })

  it('does not confuse bold with single-star italic', () => {
    const [block] = blocks('**only bold**')
    expect(block.children?.[0].marks).toEqual(['strong'])
    expect(block.children?.[0].text).toBe('only bold')
  })
})

describe('stripAuthoringPreamble', () => {
  const TITLE = 'The Same Money, Counted Three Times'

  it('drops the full house-style preamble and opens on the prose', () => {
    const markdown = [
      `# ${TITLE}`,
      '',
      '**Subject Line:** The AI financing loop hiding in plain sight.',
      '',
      '**Preview Text:** Nvidia reportedly standing behind OpenAI\'s debt.',
      '',
      '## Article',
      '',
      '**Executive Summary**',
      '',
      'Nvidia is reportedly in talks to guarantee $250 billion.',
    ].join('\n')

    expect(stripAuthoringPreamble(markdown, TITLE)).toBe(
      ['**Executive Summary**', '', 'Nvidia is reportedly in talks to guarantee $250 billion.'].join('\n')
    )
  })

  it('leaves a body that carries no preamble untouched', () => {
    const markdown = '**Executive Summary**\n\nThe first real paragraph.'
    expect(stripAuthoringPreamble(markdown, TITLE)).toBe(markdown)
  })

  it('keeps a leading heading that is not the article title', () => {
    const markdown = '# A Different Heading\n\nBody copy.'
    expect(stripAuthoringPreamble(markdown, TITLE)).toBe(markdown)
  })

  // Inverted 28 November 2026 (Clive: leftover scaffolding blocks publication,
  // and the strip runs anywhere). This test used to assert the opposite.
  it('strips a "Preview Text:" paragraph wherever it sits', () => {
    const markdown = [
      `# ${TITLE}`,
      '',
      'Opening paragraph.',
      '',
      '**Preview Text:** left behind by the voice pass.',
      '',
      'Closing paragraph.',
    ].join('\n')

    expect(stripAuthoringPreamble(markdown, TITLE)).toBe(['Opening paragraph.', '', 'Closing paragraph.'].join('\n'))
  })

  it('strips the preamble without a title and tolerates unbolded labels', () => {
    const markdown = 'Subject Line: something\nPreview Text: something else\n\n## Article\n\nReal body.'
    expect(stripAuthoringPreamble(markdown)).toBe('Real body.')
  })

  // Inverted 28 November 2026, as above.
  it('removes an "Article" heading after the prose has started', () => {
    const markdown = 'Opening paragraph.\n\n## Article\n\nMore.'
    expect(stripAuthoringPreamble(markdown, TITLE)).toBe('Opening paragraph.\n\nMore.')
  })

  it('removes a headline that differs from the title only in punctuation, so the rest is stripped too', () => {
    // The live BIS Briefing: the body h1 read "Loophole. What" where the title
    // read "Loophole: What", and the head-only strip stopped right there.
    const title = 'BIS Closes the Remote-Access Loophole: What Data-Centre Operators Must Do'
    const markdown = [
      '# BIS Closes the Remote-Access Loophole. What Data-Centre Operators Must Do',
      '',
      'Subject Line: The new rule makes compute access the controlled act.',
      '',
      'Preview Text: RIN 0694-AK50 applies now.',
      '',
      '## Article',
      '',
      'Executive Summary',
    ].join('\n')
    const out = extractAuthoringFurniture(markdown, title)
    expect(out.body).toBe('Executive Summary')
    expect(out.subjectLine).toBe('The new rule makes compute access the controlled act.')
    expect(out.previewText).toBe('RIN 0694-AK50 applies now.')
  })

  it('keeps a heading that merely contains the word Article', () => {
    const markdown = 'Intro.\n\n## Article 50 and the deployer\n\nBody.'
    expect(stripAuthoringPreamble(markdown, TITLE)).toBe(markdown)
  })

  it('keeps a paragraph that quotes a subject line mid-sentence', () => {
    const markdown = 'The email went out with the subject line: "Final notice".'
    expect(stripAuthoringPreamble(markdown, TITLE)).toBe(markdown)
  })
})

describe('extractAuthoringFurniture', () => {
  const TITLE = 'The Same Money, Counted Three Times'

  it('reads the front matter house style now asks for, and leaves the body alone', () => {
    const markdown = [
      '---',
      `title: "${TITLE}"`,
      'subjectLine: The AI financing loop hiding in plain sight.',
      'previewText: Nvidia reportedly standing behind OpenAI’s debt.',
      '---',
      '',
      'Nvidia is reportedly in talks to guarantee $250 billion.',
    ].join('\n')
    expect(extractAuthoringFurniture(markdown)).toEqual({
      body: 'Nvidia is reportedly in talks to guarantee $250 billion.',
      title: TITLE,
      subjectLine: 'The AI financing loop hiding in plain sight.',
      previewText: 'Nvidia reportedly standing behind OpenAI’s debt.',
    })
  })

  it('reads the legacy bold lines into the same fields', () => {
    const markdown = `# ${TITLE}\n\n**Subject Line:** One.\n\n**Preview Text:** Two.\n\n## Article\n\nBody.`
    expect(extractAuthoringFurniture(markdown, TITLE)).toEqual({
      body: 'Body.',
      subjectLine: 'One.',
      previewText: 'Two.',
    })
  })

  it('prefers front matter over a stray line in the body', () => {
    const markdown = '---\nsubjectLine: From front matter\n---\n\nBody.\n\nSubject Line: Stray\n'
    const out = extractAuthoringFurniture(markdown)
    expect(out.subjectLine).toBe('From front matter')
    expect(out.body.trim()).toBe('Body.')
  })

  it('treats a leading rule with no furniture keys as a rule, not front matter', () => {
    const markdown = '---\n\nBody.\n\n---\n\nMore.'
    expect(extractAuthoringFurniture(markdown).body).toBe(markdown)
  })

  it('removes a one-line paragraph that repeats the title', () => {
    expect(stripAuthoringPreamble(`Intro.\n\n${TITLE}\n\nBody.`, TITLE)).toBe('Intro.\n\nBody.')
  })

  it('leaves nothing for the scaffolding guard to find once converted', () => {
    const markdown = [
      `# ${TITLE}`,
      '',
      '**Subject Line:** One.',
      '',
      '## Article',
      '',
      'Body opens.',
      '',
      '**Preview Text:** Two.',
      '',
      `## ${TITLE.toUpperCase()}`,
      '',
      'Body closes.',
    ].join('\n')
    const body = markdownToPortableText(stripAuthoringPreamble(markdown, TITLE))
    expect(findScaffolding({ title: TITLE, body })).toEqual([])
    expect(body).toHaveLength(2)
  })
})
