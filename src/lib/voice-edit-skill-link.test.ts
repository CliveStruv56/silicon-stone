import { describe, expect, it } from 'vitest'
import { lstatSync, readlinkSync, realpathSync } from 'node:fs'
import { join, dirname, resolve } from 'node:path'

/**
 * `.claude/skills/voice-edit` is how Claude Code finds the voice-edit skill in
 * this repo. Until 28 November 2026 it was an untracked COPY of
 * `.agent/skills/voice-edit`, last refreshed in June, so the terminal
 * `/voice-edit` pass enforced rules the prompts had moved on from. It is now a
 * tracked symlink, and a symlink cannot drift. If this fails because someone
 * replaced the link with a directory, put the link back rather than syncing
 * the copy: scripts/gen-style-rules.mjs already keeps the one real copy's
 * references in step with .agent/rules/style.
 */

const ROOT = resolve(dirname(new URL(import.meta.url).pathname), '../..')
const LINK = join(ROOT, '.claude/skills/voice-edit')

describe('the Claude Code voice-edit skill', () => {
  it('is a symlink, not a copy', () => {
    expect(lstatSync(LINK).isSymbolicLink()).toBe(true)
  })

  it('points at the canonical skill with a relative path, so it works in any checkout', () => {
    expect(readlinkSync(LINK)).toBe('../../.agent/skills/voice-edit')
    expect(realpathSync(LINK)).toBe(realpathSync(join(ROOT, '.agent/skills/voice-edit')))
  })
})
