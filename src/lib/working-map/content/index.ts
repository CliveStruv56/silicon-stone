import * as core from './core'
import * as sectors from './sectors'
import * as jobs from './jobs'
import * as questions from './questions'
import * as resultCopy from './result-copy'
import * as pageCopy from './page-copy'
import * as examples from './examples'

/**
 * Every content module, in one object. Used by the plain-words test (which
 * walks every string in it) and the pack fingerprint (which hashes it).
 * A new content file must be added here, or neither guard sees it.
 */
export const PACK_CONTENT = {
  core,
  sectors,
  jobs,
  questions,
  resultCopy,
  pageCopy,
  examples,
}

export { MAP_PACK_VERSION, MAP_PACK_DATE, MAP_PACK_FINGERPRINT, MAP_PACK_CHANGELOG } from './version'
