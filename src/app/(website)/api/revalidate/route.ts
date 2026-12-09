import { type NextRequest, NextResponse } from 'next/server'
import { parseBody } from 'next-sanity/webhook'
import { invalidatePublicContent } from '@/lib/revalidate-public-content'

const MAX_REVALIDATE_BODY_BYTES = 50_000

export async function POST(req: NextRequest) {
    try {
        const contentLength = Number(req.headers.get('content-length') || 0)
        if (!contentLength || contentLength > MAX_REVALIDATE_BODY_BYTES) {
            return new Response('Request too large', { status: 413 })
        }

        const { isValidSignature, body } = await parseBody<{ _type: string; slug?: { current: string } }>(
            req,
            process.env.SANITY_REVALIDATE_SECRET,
        )

        if (!isValidSignature) {
            return new Response('Invalid Signature', { status: 401 })
        }

        if (!body?._type) {
            return new Response('Bad Request', { status: 400 })
        }

        // NOTE: **no webhook calls this route.** The Sanity plan includes two
        // webhooks and both are spoken for (vectorize, on-publish); creating a
        // third returns 400 (established 2026-09-04).
        //
        // Publish-time invalidation therefore happens in /api/on-publish, which
        // calls the same helper on every delivery (since 2026-12-09). Before
        // that, the only invalidation was <SanityLive /> in the website layout,
        // which frees tags only for events a connected browser receives — so a
        // publish made with no public page open stayed stale indefinitely.
        //
        // This route stays because it is signature-verified, costs nothing,
        // and shares the helper, so it cannot drift from on-publish: if the plan
        // ever gains a slot, pointing a webhook here needs no code change.
        invalidatePublicContent({ _type: body._type, slug: body.slug?.current })

        return NextResponse.json({
            status: 200,
            revalidated: true,
            now: Date.now(),
        })
    } catch (err) {
        // Logged in full, returned as nothing. The caller here is unauthenticated
        // until parseBody() has verified the signature, and this catch covers
        // that verification too — so err.message could describe internals to
        // someone who has not proved they may ask.
        console.error('Revalidate webhook failed:', err)
        return new Response('Revalidation failed', { status: 500 })
    }
}
