import { Header, Footer } from '@/components/layout'
import { FollowOnBriefing } from '@/components/advisory/FollowOnBriefing'
import { WorkingMapStarter } from '@/components/tools/working-map/WorkingMapStarter'
import { PAID_ROUTE } from '@/lib/working-map/content/page-copy'

export default function WorkingMapStarterPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="flex-1 bg-background">
        <WorkingMapStarter />
        <div className="print:hidden">
          <FollowOnBriefing eyebrow={PAID_ROUTE.bandEyebrow} intro={PAID_ROUTE.bandIntro} />
        </div>
      </main>
      <Footer />
    </div>
  )
}
