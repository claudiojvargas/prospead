import { category } from '../config/catalog'
import {
  consultativeTemplate,
  outreachTemplates,
  type OutreachTemplate,
  type OutreachVariable,
} from '../config/outreach-templates'
import {
  checklist,
  checks,
  type Company,
  type Overlay,
} from '../schemas/prospect'
import { type OutreachDraft } from '../schemas/outreach'
import { key, slug } from './prospect-loader'

type Issue = Company['issues'][number]
const checklistByIssue = {
  site_indisponivel: [checklist[1], checks[2]],
  layout_desatualizado: [checklist[2], checks[1]],
  site_nao_responsivo: [checklist[3], checks[1]],
  nao_responsivo: [checklist[3], checks[1]],
  performance_ruim: [checklist[4], checks[1]],
  baixa_performance: [checklist[4], checks[1]],
  excesso_requisicoes: [checklist[5], checks[1]],
  problemas_seo: [checklist[7], checks[1]],
  links_quebrados: [checklist[8], checks[1]],
  loja_virtual_com_erros: [checklist[9], checks[1]],
  falhas_atendimento: [checklist[10], checks[1]],
  falha_atendimento: [checklist[10], checks[1]],
  ausencia_automacao: [checklist[11], checks[1]],
  oportunidade_sistema_personalizado: [checklist[12], checks[1]],
} satisfies Record<
  string,
  [(typeof checklist)[number], (typeof checks)[number]]
>

const severity: Record<string, number> = {
  critica: 4,
  critical: 4,
  alta: 3,
  high: 3,
  media: 2,
  medium: 2,
  baixa: 1,
  low: 1,
}

export const outreachIssueId = (issue: Issue) =>
  JSON.stringify([
    issue.type,
    issue.description,
    issue.date,
    issue.source,
    issue.evidence,
  ])

export function outreachIssues(company: Company, overlay: Overlay) {
  const found = company.issues.map((issue) => {
    const id = outreachIssueId(issue)
    const explicit = overlay.issueReviews?.[id]
    const rule = checklistByIssue[issue.type as keyof typeof checklistByIssue]
    const checklistMatch = !!rule && overlay.checks?.[rule[0]] === rule[1]
    const verified = explicit ? explicit.confirmed : checklistMatch
    const label = category(issue.type)[0]
    const opportunity =
      company.opportunities.find((item) => {
        const problem = key(item.problem ?? '')
        return (
          !!problem &&
          [issue.type, label, issue.description].some(
            (field) => field && key(field) === problem,
          )
        )
      }) ??
      (company.issues.length === 1 && company.opportunities.length === 1
        ? company.opportunities[0]
        : undefined)

    return {
      id,
      issue,
      label,
      verified,
      verifiedAt:
        explicit?.at ?? (checklistMatch ? overlay.validatedAt : undefined),
      opportunity,
    }
  })
  return [...new Map(found.map((item) => [item.id, item])).values()].sort(
    (a, b) =>
      Number(b.verified) - Number(a.verified) ||
      (severity[slug(b.issue.severity ?? '')] ?? 0) -
        (severity[slug(a.issue.severity ?? '')] ?? 0),
  )
}
export type OutreachIssue = ReturnType<typeof outreachIssues>[number]

export const templateById = (id: string) =>
  outreachTemplates.find((template) => template.id === id && template.available)
export const compatibleTemplate = (
  template: OutreachTemplate,
  problem?: OutreachIssue,
) =>
  !template.problemTypes.length ||
  (!!problem?.verified && template.problemTypes.includes(problem.issue.type))

export function recommendTemplate(problem?: OutreachIssue) {
  return (
    outreachTemplates.find(
      (template) =>
        template.available &&
        template.problemTypes.length &&
        compatibleTemplate(template, problem),
    ) ?? consultativeTemplate
  )
}

export function resolveVariables(
  raw: string,
  values: Partial<Record<string, string>>,
) {
  const text = raw.replace(/\{\{\s*([\w]+)\s*\}\}/g, (match, field: string) =>
    Object.hasOwn(values, field) && values[field]?.trim()
      ? values[field]!.trim()
      : match,
  )
  const unresolved = [
    ...new Set(
      [...text.matchAll(/\{\{([^{}]*)\}\}/g)].map((match) => match[1].trim()),
    ),
  ]
  return { text, unresolved }
}

export function outreachValues(
  company: Company,
  problem?: OutreachIssue,
  sender?: string,
): Partial<Record<OutreachVariable, string>> {
  return {
    empresa: company.name ?? company.legalName ?? 'sua empresa',
    responsavel: company.contactPerson,
    cidade: company.city,
    estado: company.state,
    segmento: company.segment,
    site: company.website,
    problema: problem?.verified ? problem.label : undefined,
    descricao_problema:
      problem?.verified &&
      problem.issue.description &&
      problem.issue.description.length <= 180
        ? problem.issue.description
        : undefined,
    gravidade: problem?.verified ? problem.issue.severity : undefined,
    oportunidade: problem?.verified
      ? (problem.opportunity?.description ?? problem.opportunity?.service)
      : undefined,
    servico: problem?.verified ? problem.opportunity?.service : undefined,
    nome_remetente: sender,
  }
}

export function generateMessage(
  template: OutreachTemplate,
  company: Company,
  problem?: OutreachIssue,
  sender?: string,
) {
  const source = compatibleTemplate(template, problem)
    ? template
    : consultativeTemplate
  const values = outreachValues(company, problem, sender)
  const greeting = values.responsavel
    ? source.body.replace(
        /^Olá, tudo bem\?/,
        () => `Olá, ${values.responsavel}, tudo bem?`,
      )
    : source.body
  return resolveVariables(greeting, values).text
}

export function createDraft(
  template: OutreachTemplate,
  company: Company,
  problem?: OutreachIssue,
  sender?: string,
  selection: OutreachDraft['selection'] = 'automatic',
): OutreachDraft {
  return {
    id: crypto.randomUUID(),
    templateId: template.id,
    selection,
    problemId: problem?.id,
    text: generateMessage(template, company, problem, sender),
    edited: false,
    updatedAt: new Date().toISOString(),
  }
}
