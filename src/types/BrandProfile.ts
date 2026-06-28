import { z } from 'zod'

const EvidenceFieldSchema = z.object({
  value: z.string().nullable(),
  evidence: z.array(z.string()),
})

const BrandProfileSchema = z.object({
  companyName: EvidenceFieldSchema,
  whatTheyDo: EvidenceFieldSchema,
  audience: EvidenceFieldSchema,
  valueProposition: EvidenceFieldSchema,
  toneOfVoice: EvidenceFieldSchema,
  colors: z.array(z.string()),
  candidateImages: z.array(
    z.object({
      url: z.string(),
      alt: z.string().nullable(),
      reason: z.string(),
    }),
  ),
})

export type BrandProfile = z.infer<typeof BrandProfileSchema>
export type EvidenceField = z.infer<typeof EvidenceFieldSchema>
export { BrandProfileSchema }
