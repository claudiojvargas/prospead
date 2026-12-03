import { category } from '../config/catalog'
import type { Entry } from '../hooks/use-prospects'
import { settingsSchema, type Settings } from '../schemas/prospect'
import {
  companyName,
  currency,
  score,
  situationOf,
  stageOf,
  ticketOf,
  validationOf,
  websiteStatus,
} from './business'

export const exportFormats = ['JSON', 'CSV', 'Markdown'] as const
export type ExportFormat = (typeof exportFormats)[number]

export function serialize(
  entries: Entry[],
  format: ExportFormat,
  weights?: Settings['weights'],
) {
  const rows = entries.map(({ company, overlay }) => {
    const metrics = score(company, overlay, weights)
    return {
      id: company.id,
      demonstracao: company.demo,
      empresa: companyName(company),
      cnpj: company.cnpj,
      cidade: company.city,
      estado: company.state,
      segmento: company.segment,
      situacao: situationOf(company, overlay),
      status_site: websiteStatus(company, overlay),
      site: company.website,
      telefone: company.phone,
      whatsapp: overlay.outreach?.whatsapp ?? company.whatsapp,
      email: company.email,
      instagram: company.instagram,
      google_maps: company.maps,
      prioridade: metrics.priority,
      score: metrics.value,
      cobertura_score: metrics.coverage,
      etapa: stageOf(overlay),
      validacao: validationOf(overlay),
      ticket: ticketOf(company, overlay),
      proposta: overlay.proposal,
      fechado: overlay.closed,
      recebido: overlay.received,
      primeiro_contato: overlay.firstContact,
      ultimo_contato: overlay.lastContact,
      follow_up: overlay.followUp,
      problemas: company.issues.map((i) => category(i.type)[0]).join(' | '),
      oportunidades: company.opportunities.map((o) => o.service).join(' | '),
      arquivos: company.files.join(' | '),
      observacoes: overlay.notes ?? company.notes,
      responsavel: overlay.owner,
      canal: overlay.channel,
      anotacoes_comerciais: overlay.salesNotes,
      motivo_perda: overlay.lostReason,
    }
  })
  if (format === 'JSON')
    return JSON.stringify(
      rows.map((r, i) => ({
        ...r,
        pesquisa: entries[i].company,
        complemento: entries[i].overlay,
      })),
      null,
      2,
    )
  if (format === 'CSV') {
    const quote = (v: unknown) => {
      const text = String(v ?? '')
      const escaped =
        typeof v === 'string' && /^[\s\uFEFF]*[=+@-]/.test(text)
          ? "'" + text
          : text
      return '"' + escaped.replaceAll('"', '""') + '"'
    }
    return (
      '\uFEFF' +
      (rows.length
        ? [
            Object.keys(rows[0]).map(quote).join(','),
            ...rows.map((row) => Object.values(row).map(quote).join(',')),
          ].join('\r\n')
        : 'empresa,cidade,etapa,validacao')
    )
  }
  const escape = (value: unknown) =>
    String(value ?? '—')
      .replace(/[\r\n]+/g, ' ')
      .replace(
        /[<>&]/g,
        (char) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;' })[char] ?? char,
      )
      .replace(/[[\]_*~`]/g, '\\$&')
  return (
    '# prospead\n\n' +
    rows
      .map((r) =>
        [
          '## ' + escape(r.empresa),
          r.demonstracao ? '> Registro de demonstração' : '',
          '- Local: ' + escape(r.cidade),
          '- Segmento: ' + escape(r.segmento),
          '- Site: ' + escape(r.site),
          '- Etapa: ' + r.etapa,
          '- Validação: ' + r.validacao,
          '- Prioridade: ' + escape(r.prioridade),
          '- Score: ' + escape(r.score),
          '- Ticket: ' + currency(r.ticket),
          '- Proposta: ' + currency(r.proposta),
          '- Fechado: ' + currency(r.fechado),
          '- Problemas: ' + escape(r.problemas || undefined),
          '- Oportunidades: ' + escape(r.oportunidades || undefined),
          '- Contato: ' + escape(r.email ?? r.whatsapp ?? r.telefone),
          '- Follow-up: ' + escape(r.follow_up),
          '- Observações: ' + escape(r.observacoes),
          '- Fontes: ' + escape(r.arquivos),
        ]
          .filter(Boolean)
          .join('\n'),
      )
      .join('\n\n')
  )
}
export function download(
  name: string,
  content: string,
  type = 'application/json',
) {
  const url = URL.createObjectURL(
    new Blob([content], { type: type + ';charset=utf-8' }),
  )
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = name
  anchor.click()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}
export function exportEntries(
  entries: Entry[],
  format: ExportFormat,
  name: string,
  weights?: Settings['weights'],
) {
  const extensions = { JSON: 'json', CSV: 'csv', Markdown: 'md' }
  const types = {
    JSON: 'application/json',
    CSV: 'text/csv',
    Markdown: 'text/markdown',
  }
  download(
    name + '.' + extensions[format],
    serialize(entries, format, weights),
    types[format],
  )
}
export function serializeBackup(data: Settings) {
  return JSON.stringify(
    { version: 1, data: settingsSchema.parse(data) },
    null,
    2,
  )
}
