import assert from 'node:assert/strict'
import { getStyleGuardrail, getHouseStyleRules, getAITells } from '../src/lib/api'
import { WRITING_PATTERN_LIMITS } from '../src/lib/writing-patterns'

/**
 * Guards against the silent-"" regression that bit getContentFocus: if the style
 * rules ever fail to reach the bundle, the generation prompt would quietly ship
 * with no house-style guardrail. These assertions fail CI instead.
 *
 * Run with: npm run test:style-rules
 */
function main() {
  const guardrail = getStyleGuardrail()
  assert.ok(guardrail.length > 200, 'guardrail should be substantial, not empty')
  assert.match(guardrail, /UK English/, 'guardrail should enforce UK English')
  assert.match(guardrail, /game-changer/, 'guardrail should ban the house hype words')
  assert.match(guardrail, /\[AUTHOR:/, 'guardrail should mandate [AUTHOR: …] placeholders over fabrication')

  assert.match(guardrail, /first use in the article body/, 'guardrail should scope the first-use acronym rule to the article body')
  assert.match(guardrail, /immediately followed by the acronym in parentheses/, 'guardrail should require Full Name (ACRONYM) on first use')

  const houseStyle = getHouseStyleRules()
  assert.ok(houseStyle.length > 500, 'house-style rules should be bundled and non-empty')
  assert.match(houseStyle, /UK English/, 'house-style should contain its UK English rule')
  assert.match(houseStyle, /Banned Words/i, 'house-style should contain the banned-words section')

  assert.match(houseStyle, /Abbreviations \(Clive, 17 November 2026\)/, 'house-style should carry the abbreviation first-use rule')
  assert.match(houseStyle, /full term followed by the abbreviation in round brackets/, 'house-style abbreviation rule should state the Full term (ABBR) form')

  assert.match(houseStyle, /Only AI, EU, UK and US may appear unexpanded/, 'house-style abbreviation rule should exempt only AI, EU, UK and US')

  // Writing-pattern limits (Clive, 28 November 2026). The numbers in the
  // prompts must be the numbers the publish preflight measures, so they are
  // read from the module rather than restated here.
  const dashRule = new RegExp(`at most \\**${WRITING_PATTERN_LIMITS.dashesPer1000}\\**(?: dashes)? per 1,000 words`)
  const contrastRule = new RegExp(`at most \\**${WRITING_PATTERN_LIMITS.contrastsPer1000}\\** per 1,000 words`)
  assert.match(houseStyle, dashRule, 'house-style should carry the per-1,000-word dash limit the preflight measures')
  assert.match(houseStyle, contrastRule, 'house-style should carry the negation-then-correction limit the preflight measures')
  assert.match(guardrail, dashRule, 'guardrail should carry the per-1,000-word dash limit')
  assert.match(guardrail, contrastRule, 'guardrail should carry the negation-then-correction limit')
  for (const [name, text] of [['house-style', houseStyle], ['guardrail', guardrail]] as const) {
    assert.doesNotMatch(text, /three per paragraph|3-per-para/i, `${name} still states the retired three-per-paragraph dash cap`)
    assert.match(text, /Stone Truth[^.]*exempt/, `${name} should exempt the Stone Truth from the contrast count`)
    assert.match(text, /[Nn]ever (?:remove|drop) an accuracy qualifier/, `${name} should forbid dropping an accuracy qualifier to meet a limit`)
  }
  assert.match(guardrail, /Target, from a published/, 'guardrail should carry a positive example')
  assert.match(guardrail, /Avoid, from one that ran/, 'guardrail should carry a negative example')
  assert.doesNotMatch(houseStyle, /followed by `\*\*Subject Line:\*\*`/, 'house-style must not ask for Subject Line in the body')

  const aiTells = getAITells()
  assert.ok(aiTells.length > 500, 'ai-tells reference should be bundled and non-empty')
  assert.match(aiTells, /tapestry/, 'ai-tells should list the grand-register vocabulary')
  assert.match(aiTells, /absence test/i, 'ai-tells should include the absence test')

  console.log('style-rules checks passed: guardrail + full house-style + ai-tells all reach the bundle.')
}

main()
