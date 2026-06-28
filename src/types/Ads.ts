import { z } from 'zod'

export const AdSchema = z.object({
  creativeIdea: z.string(),
  primaryText: z.string(),
  headline: z.string(),
  description: z.string(),
  cta: z.string(),
  selectedImageUrl: z.string().nullable(),
})

export const GenerateAdsSchema = z.object({
  ads: z.array(AdSchema).min(1).max(3),
})

export type Ad = z.infer<typeof AdSchema>
export type GenerateAds = z.infer<typeof GenerateAdsSchema>
