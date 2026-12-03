import { z } from 'zod'
import { outreachSchema } from './outreach'

export const stages = [
  'Identificado',
  'Aguardando validação',
  'Validado',
  'Pronto para contato',
  'Contato realizado',
  'Aguardando resposta',
  'Em negociação',
  'Proposta enviada',
  'Fechado',
  'Perdido',
  'Descartado',
] as const
export const validations = [
  'Pendente',
  'Validada',
  'Em revisão',
  'Descartada',
] as const
export const priorities = ['Crítica', 'Alta', 'Média', 'Baixa'] as const
export const checklist = [
  'Empresa ainda está ativa',
  'Site está disponível',
  'Site possui layout antigo',
  'Site possui problemas de responsividade',
  'Site possui problemas de performance',
  'Site possui requisições excessivas',
  'Site possui falhas de navegação',
  'Site possui problemas de SEO',
  'Site possui links quebrados',
  'Loja virtual possui erros',
  'Fluxo de atendimento possui falhas',
  'Existe oportunidade de automação',
  'Existe oportunidade de sistema personalizado',
  'Contato comercial disponível',
  'Oportunidade comercial confirmada',
] as const
export const checks = [
  'Não verificado',
  'Confirmado',
  'Não identificado',
] as const

const date = z.iso.date()
const amount = z.number().finite().nonnegative()
const scalar = z.union([z.string(), z.number(), z.boolean()])
const optionalText = z.string().optional()
export const issueSchema = z.object({
  type: z.string(),
  description: optionalText,
  severity: optionalText,
  evidence: optionalText,
  source: optionalText,
  date: optionalText,
})
export const opportunitySchema = z.object({
  service: z.string(),
  description: optionalText,
  min: amount.optional(),
  max: amount.optional(),
  complexity: optionalText,
  problem: optionalText,
})
export const companySchema = z
  .object({
    originalId: optionalText,
    name: optionalText,
    legalName: optionalText,
    cnpj: optionalText,
    segment: optionalText,
    city: optionalText,
    state: optionalText,
    address: optionalText,
    situation: optionalText,
    website: optionalText,
    siteStatus: optionalText,
    phone: optionalText,
    whatsapp: optionalText,
    email: optionalText,
    instagram: optionalText,
    facebook: optionalText,
    linkedin: optionalText,
    maps: optionalText,
    issues: z.array(issueSchema),
    opportunities: z.array(opportunitySchema),
    technical: z.record(z.string(), scalar),
    technologies: z.array(z.string()),
    priority: z.enum(priorities).optional(),
    ticket: amount.optional(),
    probability: z.number().min(0).max(100).optional(),
    urgency: z.number().min(0).max(100).optional(),
    ease: z.number().min(0).max(100).optional(),
    contactPerson: optionalText,
    approach: optionalText,
    sources: z.array(z.string()),
    notes: optionalText,
    researchDate: date.optional(),
    demo: z.boolean(),
    extraData: z.record(z.string(), z.unknown()),
  })
  .refine(
    (c) => !!(c.originalId || c.name || c.legalName || c.cnpj || c.website),
    'Empresa sem identificação mínima.',
  )
export type CompanyData = z.infer<typeof companySchema>
export type Company = CompanyData & {
  id: string
  aliases: string[]
  files: string[]
  originals: { file: string; record: unknown }[]
  conflicts: Record<string, string[]>
}
export type Priority = (typeof priorities)[number]
export type Stage = (typeof stages)[number]
export type Validation = (typeof validations)[number]

export const overlaySchema = z.object({
  validation: z.enum(validations).optional(),
  issueReviews: z
    .record(
      z.string(),
      z.object({ confirmed: z.boolean(), at: z.iso.datetime() }),
    )
    .optional(),
  outreach: outreachSchema.optional(),
  validatedAt: optionalText,
  checks: z.record(z.string(), z.enum(checks)).optional(),
  evidence: z.array(z.string()).optional(),
  notes: optionalText,
  priority: z.enum(priorities).optional(),
  stage: z.enum(stages).optional(),
  favorite: z.boolean().optional(),
  estimated: amount.optional(),
  proposal: amount.optional(),
  closed: amount.optional(),
  received: amount.optional(),
  firstContact: date.optional(),
  lastContact: date.optional(),
  followUp: date.optional(),
  channel: optionalText,
  owner: optionalText,
  salesNotes: optionalText,
  lostReason: optionalText,
  history: z
    .array(z.object({ at: z.iso.datetime(), text: z.string().min(1) }))
    .optional(),
})
export type Overlay = z.infer<typeof overlaySchema>

export const weightKeys = [
  'severity',
  'urgency',
  'financial',
  'contact',
  'ease',
  'active',
] as const
export const weightSchema = z
  .object({
    severity: amount.max(30),
    urgency: amount.max(20),
    financial: amount.max(20),
    contact: amount.max(15),
    ease: amount.max(10),
    active: amount.max(5),
  })
  .refine(
    (v) => Object.values(v).some((n) => n > 0),
    'Configure pelo menos um peso positivo.',
  )
export const goalSchema = z
  .object({ amount: amount.positive(), start: date, end: date })
  .refine(
    (v) => v.end >= v.start,
    'A data final deve ser igual ou posterior à inicial.',
  )
export const settingsSchema = z.object({
  overlays: z.record(z.string(), overlaySchema),
  theme: z.enum(['dark', 'light']),
  collapsed: z.boolean(),
  showDemo: z.boolean(),
  view: z.enum(['table', 'cards']),
  pipelineView: z.enum(['kanban', 'table']),
  columns: z.array(z.string()),
  reviewedDuplicates: z.array(z.string()).default([]),
  pageSize: z.number().int().min(5).max(100),
  weights: weightSchema,
  goal: goalSchema,
  templates: z.record(z.string(), z.string()),
  senderName: optionalText,
})
export const backupSchema = z.object({
  version: z.literal(1),
  data: settingsSchema,
})
export type Settings = z.infer<typeof settingsSchema>
