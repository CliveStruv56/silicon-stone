import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'
import { ARTICLE_FORMAT_LABELS, deriveArticleFormat, type ArticleFormatFields } from '@/lib/article-format'

/**
 * The badge at the top of an /intelligence card (grid and featured).
 *
 * A Practical Move shows "Practical Move" in place of the tier badge, so it
 * reads as its own thing rather than as one more briefing (owner decision,
 * 4 December 2026). Every other card keeps its tier badge exactly as before,
 * and an untiered article that is not a Practical Move shows no badge.
 *
 * The Practical Move fill is the ink colour with the page colour on it: it
 * flips with the theme, clears contrast in both, and matches no tier colour.
 */
export function FeedBadge({
  article,
  tierClassName,
  className,
}: {
  article: ArticleFormatFields
  /** The tier's own fill, from the feed's tier styles. */
  tierClassName: string
  className?: string
}) {
  if (deriveArticleFormat(article) === 'practical-move') {
    return (
      <Badge className={cn('font-ui-mono uppercase bg-text-primary text-slate-deep', className)}>
        {ARTICLE_FORMAT_LABELS['practical-move']}
      </Badge>
    )
  }
  if (!article.intelligenceTier) return null
  return (
    <Badge className={cn('font-ui-mono', className, tierClassName)}>
      {article.intelligenceTier.toUpperCase()}
    </Badge>
  )
}
