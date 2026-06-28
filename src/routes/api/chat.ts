import { extractBrandProfile, generateAds } from '#/lib/adGeneration'
import { PageEvidenceError, extractPageEvidence } from '#/lib/extractEvidence'
import { createFileRoute } from '@tanstack/react-router'
import type { PageEvidence } from '#/types/PageEvidence'

type CreateAdsRequest = {
  url?: unknown
}

export const Route = createFileRoute('/api/chat')({
  server: {
    handlers: {
      POST: async ({ request }) => {
        if (!process.env.OPENROUTER_API_KEY) {
          return Response.json(
            {
              ok: false,
              ads: [],
              error: 'OPENROUTER_API_KEY not configured',
            },
            { status: 500 },
          )
        }

        const { url } = (await request.json()) as CreateAdsRequest
        if (typeof url !== 'string' || !url.trim()) {
          return Response.json(
            {
              ok: false,
              ads: [],
              error: 'Enter a valid website URL.',
            },
            { status: 400 },
          )
        }

        let pageEvidence: PageEvidence
        try {
          pageEvidence = await extractPageEvidence(url)
        } catch (error) {
          if (error instanceof PageEvidenceError) {
            return Response.json(
              {
                ok: false,
                ads: [],
                error: error.message,
                code: error.code,
              },
              { status: error.status },
            )
          }

          throw error
        }
        console.log(JSON.stringify(pageEvidence, null, 2))
        const brandProfile = await extractBrandProfile(pageEvidence)

        try {
          const adsResult = await generateAds(brandProfile)

          return Response.json({
            ok: true,
            brandProfile,
            ads: adsResult.ads,
          })
        } catch (error) {
          return Response.json(
            {
              ok: false,
              brandProfile,
              ads: [],
              error:
                'The ad generation model is temporarily overloaded. Try again.',
            },
            { status: 503 },
          )
        }
      },
    },
  },
})
