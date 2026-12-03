import { z } from 'zod'

const at = z.iso.datetime()
export const outreachDraftSchema = z.object({
  id: z.string().min(1),
  templateId: z.string().min(1),
  selection: z.enum(['automatic', 'manual']),
  problemId: z.string().optional(),
  text: z.string(),
  edited: z.boolean(),
  updatedAt: at,
  savedAt: at.optional(),
  copiedAt: at.optional(),
})
export type OutreachDraft = z.infer<typeof outreachDraftSchema>

const interactionSchema = z.object({
  id: z.string().min(1),
  draftId: z.string().min(1),
  channel: z.literal('WhatsApp'),
  number: z.string().regex(/^[1-9]\d{7,14}$/),
  templateId: z.string(),
  templateName: z.string(),
  problemId: z.string().optional(),
  problem: z.string().optional(),
  message: z.string().min(1),
  openedAt: at,
  confirmedAt: at.optional(),
  responseAt: at.optional(),
  notes: z.string().optional(),
})
export type OutreachInteraction = z.infer<typeof interactionSchema>

export const outreachSchema = z.object({
  draft: outreachDraftSchema.optional(),
  whatsapp: z.string().optional(),
  interactions: z.array(interactionSchema).optional(),
})
