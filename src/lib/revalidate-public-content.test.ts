import { beforeEach, describe, expect, it, vi } from 'vitest'

const cache = vi.hoisted(() => ({ revalidateTag: vi.fn(), revalidatePath: vi.fn() }))
vi.mock('next/cache', () => cache)

import {
  PUBLIC_CONTENT_TAGS,
  invalidatePublicContent,
  publicContentPaths,
} from './revalidate-public-content'

beforeEach(() => {
  cache.revalidateTag.mockReset()
  cache.revalidatePath.mockReset()
})

describe('publicContentPaths', () => {
  it('always includes the homepage and /intelligence', () => {
    expect(publicContentPaths({})).toEqual(['/', '/intelligence'])
  })

  it('adds the article page for an article with a slug', () => {
    expect(publicContentPaths({ _type: 'article', slug: 'x' })).toContain('/analysis/x')
  })

  it('never treats a series slug as an article slug', () => {
    const paths = publicContentPaths({ _type: 'series', slug: 'chips' })
    expect(paths).toContain('/intelligence/series')
    expect(paths).toContain('/intelligence/series/chips')
    expect(paths).not.toContain('/analysis/chips')
  })

  it('ignores a blank slug and an unknown type', () => {
    expect(publicContentPaths({ _type: 'article', slug: '  ' })).toEqual(['/', '/intelligence'])
    expect(publicContentPaths({ _type: 'author', slug: 'clive' })).toEqual(['/', '/intelligence'])
  })
})

describe('invalidatePublicContent', () => {
  it('frees the tag every sanityFetch result carries', () => {
    expect(PUBLIC_CONTENT_TAGS).toContain('sanity')
    invalidatePublicContent({ _type: 'article', slug: 'x' })
    expect(cache.revalidateTag).toHaveBeenCalledWith('sanity')
    expect(cache.revalidateTag).toHaveBeenCalledWith('sector-reports')
    expect(cache.revalidatePath).toHaveBeenCalledWith('/analysis/x')
  })

  it('frees the tags even when nothing is known about the document', () => {
    invalidatePublicContent({})
    expect(cache.revalidateTag).toHaveBeenCalledWith('sanity')
  })
})
