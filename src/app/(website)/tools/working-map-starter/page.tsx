import { Header, Footer } from '@/components/layout'
import { FollowOnBriefing } from '@/components/advisory/FollowOnBriefing'
import { WorkingMapStarter } from '@/components/tools/working-map/WorkingMapStarter'
import { TOOL_NAME } from '@/lib/working-map/content/page-copy'

export default function WorkingMapStarterPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="flex-1 bg-background">
        <WorkingMapStarter />
        <div className="print:hidden">
          <FollowOnBriefing toolName={TOOL_NAME} />
        </div>
      </main>
      <Footer />
    </div>
  )
}
