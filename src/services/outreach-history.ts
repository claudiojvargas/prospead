import { stages, type Overlay } from '../schemas/prospect'
import type { OutreachDraft, OutreachInteraction } from '../schemas/outreach'
import { dateISO, stageOf } from './business'
import { normalizeWhatsApp, whatsAppLink } from './whatsapp'

export type OutreachAction =
  | { type: 'draft'; draft: OutreachDraft }
  | {
      type: 'draft-status'
      draft: OutreachDraft
      status: 'savedAt' | 'copiedAt'
    }
  | { type: 'whatsapp'; number?: string }
  | {
      type: 'open'
      draft: OutreachDraft
      number: string
      message: string
      templateName: string
      problem?: string
    }
  | { type: 'confirm'; id: string; followUp?: string }
  | { type: 'response'; id: string }
  | { type: 'notes'; id: string; notes: string }

export function applyOutreach(
  previous: Overlay,
  action: OutreachAction,
  now = new Date(),
): { next: Partial<Overlay>; note?: string } | undefined {
  const outreach = previous.outreach ?? {}
  const at = now.toISOString()
  if (action.type === 'draft')
    return { next: { outreach: { ...outreach, draft: action.draft } } }

  if (action.type === 'draft-status') {
    if (outreach.draft && outreach.draft.id !== action.draft.id) return
    return {
      next: {
        outreach: {
          ...outreach,
          draft: { ...(outreach.draft ?? action.draft), [action.status]: at },
        },
      },
    }
  }

  if (action.type === 'whatsapp') {
    const whatsapp = action.number
      ? normalizeWhatsApp(action.number)
      : undefined
    if (action.number && !whatsapp) return
    return {
      next: { outreach: { ...outreach, whatsapp: whatsapp && '+' + whatsapp } },
    }
  }

  const interactions = outreach.interactions ?? []
  if (action.type === 'open') {
    const number = normalizeWhatsApp(action.number)
    if (!number || !whatsAppLink('+' + number, action.message)) return
    const sameAttempt = interactions.some(
      (item) =>
        item.draftId === action.draft.id &&
        item.number === number &&
        item.message === action.message,
    )
    if (sameAttempt) return
    const interaction: OutreachInteraction = {
      id: crypto.randomUUID(),
      draftId: action.draft.id,
      channel: 'WhatsApp',
      number,
      templateId: action.draft.templateId,
      templateName: action.templateName,
      problemId: action.draft.problemId,
      problem: action.problem,
      message: action.message,
      openedAt: at,
    }
    return {
      next: {
        outreach: {
          ...outreach,
          draft: outreach.draft ?? action.draft,
          interactions: [...interactions, interaction],
        },
      },
    }
  }

  const item = interactions.find((interaction) => interaction.id === action.id)
  if (!item) return
  const withChange = (patch: Partial<OutreachInteraction>) => ({
    ...outreach,
    interactions: interactions.map((entry) =>
      entry.id === item.id ? { ...entry, ...patch } : entry,
    ),
  })

  if (action.type === 'notes')
    return {
      next: {
        outreach: withChange({ notes: action.notes.trim() || undefined }),
      },
    }
  if (action.type === 'response') {
    if (!item.confirmedAt || item.responseAt) return
    return {
      next: { outreach: withChange({ responseAt: at }) },
      note: 'Resposta recebida pelo WhatsApp',
    }
  }
  if (item.confirmedAt) return
  const stage = stageOf(previous)
  const shouldAdvance =
    stages.indexOf(stage) < stages.indexOf('Contato realizado')
  const date = dateISO(now)
  return {
    next: {
      outreach: withChange({ confirmedAt: at }),
      firstContact: previous.firstContact ?? date,
      lastContact: date,
      channel: 'WhatsApp',
      ...(shouldAdvance ? { stage: 'Contato realizado' as const } : {}),
      ...(action.followUp ? { followUp: action.followUp } : {}),
    },
    note: shouldAdvance ? undefined : 'Contato pelo WhatsApp confirmado',
  }
}
