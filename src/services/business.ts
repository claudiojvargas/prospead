import { criteriaLabels, defaultWeights } from '../config/catalog'
import {
  checks,
  overlaySchema,
  weightKeys,
  type Company,
  type Overlay,
  type Priority,
  type Settings,
} from '../schemas/prospect'
import { safeUrl, slug } from './prospect-loader'

export const currency = (value?: number) =>
  value == null
    ? '—'
    : new Intl.NumberFormat('pt-BR', {
        style: 'currency',
        currency: 'BRL',
      }).format(value)
export const compactMoney = (value?: number) =>
  value == null
    ? '—'
    : new Intl.NumberFormat('pt-BR', {
        style: 'currency',
        currency: 'BRL',
        maximumFractionDigits: 0,
      }).format(value)
export const dateLabel = (value?: string) =>
  value
    ? new Date(
        value.length === 10 ? value + 'T12:00:00' : value,
      ).toLocaleDateString('pt-BR')
    : '—'
export const dateISO = (d = new Date()) =>
  [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, '0'),
    String(d.getDate()).padStart(2, '0'),
  ].join('-')
export const addDays = (d: Date, days: number) => {
  const next = new Date(d)
  next.setDate(next.getDate() + days)
  return next
}
export const companyName = (c: Company) =>
  c.name ?? c.legalName ?? c.cnpj ?? c.website ?? c.originalId ?? 'Empresa'
export const formatKey = (key: string) =>
  key
    .replaceAll('_', ' ')
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/^./, (l) => l.toUpperCase())
export const validationOf = (o: Overlay) => o.validation ?? 'Pendente'
export const stageOf = (o: Overlay) => o.stage ?? 'Identificado'
export const ticketOf = (c: Company, o: Overlay) => o.estimated ?? c.ticket
export const sumKnown = (entries: (number | undefined)[]) =>
  entries.some((v) => v != null)
    ? entries.reduce<number>((sum, v) => sum + (v ?? 0), 0)
    : undefined
export const situationOf = (c: Company, o: Overlay) =>
  o.checks?.['Empresa ainda está ativa'] === checks[1]
    ? 'Ativa'
    : o.checks?.['Empresa ainda está ativa'] === checks[2]
      ? c.situation === 'Inativa'
        ? 'Inativa'
        : 'Não verificada'
      : c.situation === 'Ativa' || c.situation === 'Inativa'
        ? c.situation
        : 'Não verificada'
export const websiteStatus = (c: Company, o: Overlay) => {
  const value = o.checks?.['Site está disponível']
  return value === checks[1]
    ? 'Disponível'
    : value === checks[2]
      ? 'Indisponível'
      : c.siteStatus &&
          !['desconhecido', 'nao_verificado', 'nao_verificada'].includes(
            slug(c.siteStatus),
          )
        ? formatKey(c.siteStatus)
        : 'Não verificado'
}
export function effectiveOverlay(
  c: Company,
  overlays: Settings['overlays'],
): Overlay {
  const aliases = c.aliases
    .filter((id) => id !== c.id)
    .map((id) => overlays[id])
    .filter(Boolean)
  const demo = c.demo
    ? overlaySchema.safeParse(c.extraData.exemplo_pipeline).data
    : undefined
  return Object.assign({}, demo, ...aliases, overlays[c.id])
}
export function score(c: Company, o: Overlay = {}, weights = defaultWeights) {
  const severityScale: Record<string, number> = {
    critica: 100,
    critical: 100,
    alta: 80,
    high: 80,
    media: 50,
    medium: 50,
    baixa: 25,
    low: 25,
  }
  const severities = c.issues.flatMap((i) => {
    const v = severityScale[slug(i.severity ?? '')]
    return v == null ? [] : [v]
  })
  const ticket = ticketOf(c, o)
  const contactCheck = o.checks?.['Contato comercial disponível']
  const situation = situationOf(c, o)
  const values = {
    severity: severities.length ? Math.max(...severities) : undefined,
    urgency: c.urgency,
    financial: ticket == null ? undefined : Math.min(ticket / 100, 100),
    contact:
      contactCheck === checks[2]
        ? 0
        : contactCheck === checks[1] ||
            contactLinks(c).some((l) =>
              ['WhatsApp', 'E-mail', 'Telefone'].includes(l.label),
            )
          ? 100
          : undefined,
    ease: c.ease,
    active:
      situation === 'Ativa' ? 100 : situation === 'Inativa' ? 0 : undefined,
  }
  const details = weightKeys.map((k) => ({
    label: criteriaLabels[k],
    weight: weights[k],
    value: values[k],
  }))
  const total = details.reduce((sum, row) => sum + row.weight, 0)
  const covered = details.reduce(
    (sum, row) => sum + (row.value != null ? row.weight : 0),
    0,
  )
  const coverage = total > 0 ? Math.round((100 * covered) / total) : 0
  const value =
    covered > 0 && coverage >= 35
      ? Math.round(
          details.reduce((sum, row) => sum + (row.value ?? 0) * row.weight, 0) /
            covered,
        )
      : undefined
  const automatic: Priority | undefined =
    value == null
      ? undefined
      : value >= 80
        ? 'Crítica'
        : value >= 60
          ? 'Alta'
          : value >= 40
            ? 'Média'
            : 'Baixa'
  return {
    value,
    coverage,
    details,
    automatic,
    priority: o.priority ?? c.priority ?? automatic,
  }
}
const phone = (v?: string) => v?.replace(/\D/g, '').slice(0, 15)
const social = (v: string | undefined, domain: string) =>
  safeUrl(v) ??
  (v && /^@?[\w.-]+$/.test(v)
    ? 'https://' + domain + '/' + encodeURIComponent(v.replace(/^@/, ''))
    : undefined)
export function contactLinks(c: Company) {
  const mobile = phone(c.whatsapp)
  const number = phone(c.phone)
  const mail =
    c.email && /^[^\s@?&#]+@[^\s@?&#]+\.[^\s@?&#]+$/.test(c.email)
      ? 'mailto:' + c.email
      : undefined
  return [
    { label: 'Site', url: c.website },
    {
      label: 'WhatsApp',
      url:
        mobile && mobile.length >= 10
          ? 'https://wa.me/' + (mobile.length <= 11 ? '55' : '') + mobile
          : undefined,
    },
    { label: 'E-mail', url: mail },
    {
      label: 'Telefone',
      url:
        number && number.length >= 8
          ? 'tel:+' + (number.length <= 11 ? '55' : '') + number
          : undefined,
    },
    { label: 'Instagram', url: social(c.instagram, 'instagram.com') },
    { label: 'Facebook', url: social(c.facebook, 'facebook.com') },
    { label: 'LinkedIn', url: safeUrl(c.linkedin) },
    { label: 'Google Maps', url: safeUrl(c.maps) },
  ].filter((item): item is { label: string; url: string } => !!item.url)
}
export function financialGoal(
  goal: Settings['goal'],
  overlays: Overlay[],
  today = dateISO(),
) {
  const inPeriod = (o: Overlay) => {
    const closedAt = o.history
      ?.find((h) => h.text.includes('→ Fechado'))
      ?.at.slice(0, 10)
    return closedAt ? closedAt >= goal.start && closedAt <= goal.end : true
  }
  const wins = overlays.filter((o) => o.stage === 'Fechado' && inPeriod(o))
  const closed = sumKnown(wins.map((o) => o.closed))
  const received = sumKnown(overlays.filter(inPeriod).map((o) => o.received))
  const remaining = Math.max(0, goal.amount - (closed ?? 0))
  const days = Math.max(
    0,
    Math.round(
      (Date.parse(goal.end) -
        Date.parse(today > goal.start ? today : goal.start)) /
        86400000,
    ) + 1,
  )
  const pricedWins = wins.filter((o) => o.closed != null)
  const average =
    closed != null && pricedWins.length ? closed / pricedWins.length : undefined
  const negotiation = sumKnown(
    overlays.filter((o) => o.stage === 'Em negociação').map((o) => o.estimated),
  )
  const proposals = sumKnown(
    overlays
      .filter((o) => o.stage === 'Proposta enviada')
      .map((o) => o.proposal),
  )
  const elapsed = Math.max(
    0,
    Math.round(
      (Date.parse(today < goal.end ? today : goal.end) -
        Date.parse(goal.start)) /
        86400000,
    ) + 1,
  )
  return {
    closed,
    received,
    remaining,
    days,
    average,
    negotiation,
    proposals,
    percent: (100 * (closed ?? 0)) / goal.amount,
    daily: days ? remaining / days : undefined,
    sales: average ? Math.ceil(remaining / average) : undefined,
    projection:
      pricedWins.length >= 2 && elapsed >= 3 && closed != null
        ? closed + (closed / elapsed) * Math.max(0, days - 1)
        : undefined,
  }
}
