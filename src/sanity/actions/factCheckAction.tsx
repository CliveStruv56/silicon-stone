import { useToast } from '@sanity/ui'
import { CheckmarkCircleIcon } from '@sanity/icons'
import type { DocumentActionComponent } from 'sanity'
import { describeExchangeFailure, fetchWithAdminSession } from '../lib/studio-session'

type FactCheckState = { status?: string }

/**
 * "Run fact-check" document action for articles. POSTs to /api/fact-check,
 * which asks a model for an automated second opinion on each checkable claim
 * and patches the report onto the document's factCheck field. The report is
 * flags for the fact-checker to rule on, not fixes (6 December 2026); the
 * wording here says so. The route authenticates via
 * the admin session cookie (same origin); when that has lapsed it is renewed
 * from the editor's Sanity login rather than sending them to /login — see
 * ../lib/studio-session. Advisory only — nothing here blocks publishing.
 */
export const FactCheckAction: DocumentActionComponent = (props) => {
  const toast = useToast()
  const doc = (props.draft ?? props.published) as { factCheck?: FactCheckState } | null
  const running = doc?.factCheck?.status === 'running'

  return {
    label: running ? 'Fact-check running…' : 'Run fact-check',
    icon: CheckmarkCircleIcon,
    disabled: !doc || running,
    title: running
      ? 'A fact-check is already in progress for this article'
      : 'Get an automated second opinion on each checkable claim: flags for the fact-checker to rule on, not fixes',
    onHandle: async () => {
      try {
        // A 401 here means the admin session lapsed while Studio stayed signed
        // in. fetchWithAdminSession renews it from the Sanity login and replays
        // the request, so the editor normally sees nothing. The /login fallback
        // below is only reached when that renewal itself fails.
        const { res, exchange } = await fetchWithAdminSession('/api/fact-check', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ documentId: props.id }),
        })
        if (res.status === 401 || res.status === 403) {
          const failure = describeExchangeFailure(exchange)
          if (failure.openLogin && typeof window !== 'undefined') {
            // Best-effort: popup blockers may swallow open().
            window.open('/login', '_blank', 'noopener')
          }
          toast.push({
            status: 'error',
            title: failure.title,
            description: failure.description,
          })
        } else if (res.status === 409) {
          toast.push({ status: 'warning', title: 'A fact-check is already running' })
        } else if (!res.ok) {
          toast.push({ status: 'error', title: `Fact-check failed to start (${res.status})` })
        } else {
          toast.push({
            status: 'success',
            title: 'Studio check started',
            description:
              'Its flags appear in the Fact Check tab within a few minutes. They are an automated second opinion: send them to the fact-checker, and do not change the article on the tool’s word.',
          })
        }
      } catch {
        toast.push({ status: 'error', title: 'Fact-check request failed — is the site running?' })
      }
      props.onComplete()
    },
  }
}
