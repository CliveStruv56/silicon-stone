import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { evidenceLine } from '@/lib/compliance-evidence'

/**
 * The evidence line. The caller decides whether it shows (`showsEvidenceLine`);
 * this renders the copy `compliance-evidence.ts` holds, so screen and export
 * cannot drift.
 */
export function EvidenceLineCard() {
  const line = evidenceLine()
  return (
    <Card id="evidence" className="scroll-mt-24 bg-stone-charcoal border-border-subtle">
      <CardHeader>
        <CardTitle className="text-lg text-text-primary">{line.heading}</CardTitle>
        <CardDescription>{line.intro}</CardDescription>
      </CardHeader>
      <CardContent className="grid gap-4 md:grid-cols-2">
        <div className="rounded-lg border border-border-subtle bg-surface-elevated p-4">
          <h3 className="text-sm font-semibold text-text-primary">{line.complianceHeading}</h3>
          <ul className="mt-2 space-y-2 text-sm text-text-primary">
            {line.compliance.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>
        <div className="rounded-lg border border-border-subtle bg-surface-elevated p-4">
          <h3 className="text-sm font-semibold text-text-primary">{line.governanceHeading}</h3>
          <ul className="mt-2 space-y-2 text-sm text-text-primary">
            {line.governance.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>
      </CardContent>
    </Card>
  )
}
