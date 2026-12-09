import type { Metadata } from 'next'

import { JsonLd } from '@/components/seo/JsonLd'
import { buildToolSchema } from '@/lib/seo'
import { META, TOOL_NAME, TOOL_PATH } from '@/lib/working-map/content/page-copy'

// Metadata lives in a server layout because the page itself is a Client Component.
export const metadata: Metadata = {
  title: META.title,
  description: META.description,
  alternates: { canonical: TOOL_PATH },
}

export default function WorkingMapStarterLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <JsonLd data={buildToolSchema({ name: TOOL_NAME, description: META.description, path: TOOL_PATH })} />
      {children}
    </>
  )
}
