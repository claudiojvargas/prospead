import { z } from 'zod'
import {
  companySchema,
  priorities,
  type Company,
  type CompanyData,
} from '../schemas/prospect'

const objectSchema = z.record(z.string(), z.unknown())
const object = (value: unknown) => objectSchema.safeParse(value).data ?? {}
const list = (value: unknown) =>
  value == null ? [] : Array.isArray(value) ? value : [value]
export const key = (value: string) =>
  value
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()
export const slug = (value: string) => key(value).replaceAll(' ', '_')
const get = (o: Record<string, unknown>, names: string) => {
  const fields = names.split('|')
  return (
    fields
      .map((name) => o[name])
      .find((v) => v != null && (typeof v !== 'string' || v.trim())) ??
    Object.entries(o).find(
      ([name, value]) => fields.includes(slug(name)) && value != null,
    )?.[1]
  )
}
const str = (v: unknown) =>
  typeof v === 'string' && v.trim()
    ? v.trim()
    : typeof v === 'number' && Number.isFinite(v)
      ? String(v)
      : undefined
const num = (v: unknown) => {
  const s = str(v)?.replace(/R\$|\s|%/g, '')
  const n = s?.includes(',')
    ? Number(s.replaceAll('.', '').replace(',', '.'))
    : Number(s)
  return Number.isFinite(n) && n >= 0 ? n : undefined
}
const percent = (v: unknown) => {
  const n = num(v)
  return n != null && n <= 100 ? n : undefined
}
export function safeUrl(value: unknown, bare = false) {
  const v = str(value)
  if (!v || /[\s\\]/.test(v)) return undefined
  const candidate =
    bare && /^[\w\p{L}-]+(?:\.[\w\p{L}-]+)+(?:[/:?#]|$)/u.test(v)
      ? 'https://' + v
      : v
  try {
    const u = new URL(candidate)
    return ['http:', 'https:'].includes(u.protocol) &&
      !u.username &&
      !u.password
      ? u.href
      : undefined
  } catch {
    return undefined
  }
}
const isoDate = (v: unknown) =>
  z.iso.date().safeParse(str(v)?.slice(0, 10)).data
const groups = {
  originalId: 'id|identificador|external_id|original_id',
  name: 'nome|empresa|nome_empresa|name|nome_fantasia|company',
  legalName: 'razao_social|legal_name',
  cnpj: 'cnpj|tax_id',
  segment: 'segmento|segment|industry|categoria',
  city: 'cidade|municipio|city',
  state: 'estado|uf|state',
  address: 'endereco|address',
  situation: 'situacao_empresa|situacao_empresarial|situacao|company_status',
  website: 'site|website|url|dominio',
  siteStatus: 'status_site|website_status|site_status',
  phone: 'telefone|phone|contato',
  whatsapp: 'whatsapp|whats_app',
  email: 'email|e_mail',
  instagram: 'instagram',
  facebook: 'facebook',
  linkedin: 'linkedin',
  maps: 'google_maps|maps',
  issues: 'problemas|falhas|issues',
  opportunities: 'oportunidades|services|solucoes',
  technical: 'analise_tecnica|technical',
  commercial: 'comercial|commercial',
  sources: 'fontes|sources',
  notes: 'observacoes|notes',
  priority: 'prioridade|priority',
  researchDate: 'data_pesquisa|data_verificacao|research_date',
  demo: 'demonstracao|demo',
  ticket: 'ticket_estimado|ticket',
  probability: 'probabilidade_fechamento|probability',
  urgency: 'urgencia|urgency',
  ease: 'facilidade|ease',
  contactPerson: 'responsavel_empresa|contact_person',
  approach: 'abordagem_sugerida|approach',
}
const known = new Set(Object.values(groups).flatMap((v) => v.split('|')))
const categories: Record<string, string> = {
  site_fora_do_ar: 'site_indisponivel',
  website_down: 'site_indisponivel',
  sem_site: 'empresa_sem_site',
  layout_antigo: 'layout_desatualizado',
  nao_responsivo: 'site_nao_responsivo',
  problemas_de_seo: 'problemas_seo',
}
const issueType = (value: string) => categories[slug(value)] ?? slug(value)
export function normalize(record: unknown, metadata: unknown = {}) {
  const parsed = objectSchema.safeParse(record)
  if (!parsed.success) return companySchema.safeParse(undefined)
  const o = parsed.data
  const m = object(metadata)
  const read = (field: keyof typeof groups) => get(o, groups[field])
  const text = (field: keyof typeof groups) => str(read(field))
  const t = object(read('technical'))
  const c = object(read('commercial'))
  const commercial = (field: keyof typeof groups) =>
    get(c, groups[field]) ?? read(field)
  const contact = object(read('phone'))
  const contactText = (field: keyof typeof groups) =>
    text(field) ?? str(get(contact, groups[field]))
  const issues = list(read('issues')).flatMap((item) => {
    const row = object(item)
    const description = str(get(row, 'descricao|description|detalhes'))
    const type =
      str(get(row, 'tipo|type|categoria')) ??
      str(item) ??
      (description ? 'outros' : undefined)
    return type
      ? [
          {
            type: issueType(type),
            description,
            severity: str(get(row, 'gravidade|severity')),
            evidence: str(get(row, 'evidencia|evidence')),
            source: str(get(row, 'fonte|source')),
            date: str(get(row, 'data_verificacao|date')),
          },
        ]
      : []
  })
  const opportunities = list(read('opportunities')).flatMap((item) => {
    const row = object(item)
    const service = str(get(row, 'servico|service|nome|name')) ?? str(item)
    return service
      ? [
          {
            service,
            description: str(get(row, 'descricao|description')),
            min: num(get(row, 'valor_minimo|min')),
            max: num(get(row, 'valor_maximo|max')),
            complexity: str(get(row, 'complexidade|complexity')),
            problem: str(get(row, 'problema|problem')),
          },
        ]
      : []
  })
  const cnpj = text('cnpj')?.replace(/\D/g, '')
  const suppliedPriority = str(commercial('priority'))
  const situation = text('situation')
  const status = text('siteStatus')
  const legalStatus =
    situation && ['ativo', 'ativa', 'active'].includes(slug(situation))
      ? 'Ativa'
      : situation &&
          ['inativa', 'inativo', 'baixada', 'encerrada', 'inactive'].includes(
            slug(situation),
          )
        ? 'Inativa'
        : situation
  return companySchema.safeParse({
    originalId: text('originalId'),
    name: text('name'),
    legalName: text('legalName'),
    cnpj: cnpj?.length === 14 ? cnpj : undefined,
    segment: text('segment'),
    city: text('city') ?? str(get(m, groups.city)),
    state: text('state') ?? str(get(m, groups.state)),
    address: text('address'),
    situation: legalStatus,
    website: safeUrl(read('website'), true),
    siteStatus: status,
    phone: contactText('phone'),
    whatsapp: contactText('whatsapp'),
    email: contactText('email'),
    instagram: contactText('instagram'),
    facebook: contactText('facebook'),
    linkedin: contactText('linkedin'),
    maps: contactText('maps'),
    issues,
    opportunities,
    technical: Object.fromEntries(
      Object.entries(t).filter(
        ([k, v]) =>
          !['tecnologias', 'technologies'].includes(k) &&
          ['number', 'string', 'boolean'].includes(typeof v),
      ),
    ),
    technologies: list(get(t, 'tecnologias|technologies')).flatMap(
      (v) => str(v) ?? [],
    ),
    priority: priorities.find((p) => slug(p) === slug(suppliedPriority ?? '')),
    ticket: num(commercial('ticket')),
    probability: percent(commercial('probability')),
    urgency: percent(commercial('urgency')),
    ease: percent(commercial('ease')),
    contactPerson: str(commercial('contactPerson')),
    approach: str(commercial('approach')),
    sources: list(read('sources')).flatMap(
      (v) => str(v) ?? str(get(object(v), 'url|link|fonte|nome')) ?? [],
    ),
    notes: text('notes'),
    researchDate:
      isoDate(read('researchDate')) ?? isoDate(get(m, groups.researchDate)),
    demo: read('demo') === true || get(m, groups.demo) === true,
    extraData: Object.fromEntries(
      Object.entries(o).filter(([k]) => !known.has(slug(k))),
    ),
  })
}

export type Source = {
  file: string
  raw: unknown
  total: number
  valid: number
  invalid: number
  duplicates: number
  city?: string
  date?: string
  errors: string[]
  demo: boolean
}
function identity(c: CompanyData) {
  const name = key(c.name ?? c.legalName ?? '')
  const city = key(c.city ?? '')
  const domain = c.website
    ? new URL(c.website).hostname.replace(/^www\./, '')
    : ''
  const scope = c.demo ? 'demo:' : ''
  return {
    name,
    city,
    domain,
    scope,
    state: key(c.state ?? ''),
    aliases: [
      c.cnpj && 'cnpj:' + c.cnpj,
      c.originalId && 'id:' + c.originalId.toLowerCase(),
      name && domain && 'dominio:' + domain + ':' + name,
      name && city && 'nome:' + name + ':' + city,
    ]
      .filter((v): v is string => !!v)
      .map((v) => scope + v),
    fallback:
      scope +
      'registro:' +
      encodeURIComponent(
        [name, c.website, key(c.state ?? ''), key(c.address ?? '')].join('|'),
      )
        .replaceAll('~', '%7E')
        .replaceAll('%', '~'),
  }
}
function unique<T>(values: T[]) {
  return [...new Map(values.map((v) => [JSON.stringify(v), v])).values()]
}
function merge(
  target: Company,
  data: CompanyData,
  file: string,
  original: unknown,
  aliases: string[],
) {
  const newer =
    !!data.researchDate &&
    (!target.researchDate || data.researchDate > target.researchDate)
  const merged = { ...target } as Company
  const scalar = (old: unknown, value: unknown, field: string) => {
    if (value == null) return old
    if (old != null && old !== value)
      merged.conflicts[field] = unique([
        ...(merged.conflicts[field] ?? []),
        String(old),
        String(value),
      ])
    const unverified = (v: unknown) =>
      typeof v === 'string' &&
      [
        'desconhecido',
        'desconhecida',
        'nao_verificado',
        'nao_verificada',
      ].includes(slug(v))
    return old == null ||
      (unverified(old) && !unverified(value)) ||
      (newer && !unverified(value))
      ? value
      : old
  }
  for (const [field, value] of Object.entries(data)) {
    if (value != null && typeof value !== 'object') {
      Object.assign(merged, {
        [field]: scalar(Reflect.get(target, field), value, field),
      })
    }
  }
  for (const [field, value] of Object.entries(data.technical)) {
    const updated = scalar(
      merged.technical[field],
      value,
      'analise_tecnica.' + field,
    )
    if (
      typeof updated === 'string' ||
      typeof updated === 'boolean' ||
      typeof updated === 'number'
    )
      merged.technical[field] = updated
  }
  merged.files = unique([...target.files, file])
  merged.aliases = unique([...target.aliases, ...aliases])
  merged.originals = [...target.originals, { file, record: original }]
  merged.issues = unique([...target.issues, ...data.issues])
  merged.opportunities = unique([
    ...target.opportunities,
    ...data.opportunities,
  ])
  merged.technologies = unique([...target.technologies, ...data.technologies])
  merged.sources = unique([...target.sources, ...data.sources])
  merged.extraData = newer
    ? { ...target.extraData, ...data.extraData }
    : { ...data.extraData, ...target.extraData }
  return merged
}

export class ProspectLoader {
  static load(files: Record<string, unknown>) {
    const companies = new Map<string, Company>()
    const aliasIndex = new Map<string, Set<string>>()
    const sources: Source[] = []
    const possible = new Set<string>()
    const addIndex = (alias: string, id: string) => {
      const bucket = aliasIndex.get(alias) ?? new Set<string>()
      bucket.add(id)
      aliasIndex.set(alias, bucket)
    }
    for (const [file, raw] of Object.entries(files).sort(([a], [b]) =>
      a.localeCompare(b),
    )) {
      if (!file.endsWith('.json')) continue
      const o = object(raw)
      const meta = get(o, 'metadata|metadados|pesquisa')
      const envelope = get(o, 'empresas|companies|prospects|leads|records')
      const records = Array.isArray(raw)
        ? raw
        : Array.isArray(envelope)
          ? envelope
          : [raw]
      const source: Source = {
        file,
        raw,
        total: records.length,
        valid: 0,
        invalid: 0,
        duplicates: 0,
        date: isoDate(get(object(meta), groups.researchDate)),
        errors: [],
        demo: get(object(meta), groups.demo) === true,
      }
      const cities = new Map<string, number>()
      let demos = 0
      for (const [i, record] of records.entries()) {
        const result = normalize(record, meta)
        if (!result.success) {
          source.invalid++
          source.errors.push(
            'Registro ' +
              (i + 1) +
              ': ' +
              result.error.issues.map((error) => error.message).join('; '),
          )
          continue
        }
        const data = result.data
        source.valid++
        if (data.demo) demos++
        if (data.city) cities.set(data.city, (cities.get(data.city) ?? 0) + 1)
        const info = identity(data)
        const domainKey = info.scope + 'shared:' + info.domain
        const nameKey = info.scope + 'review:' + info.name
        const related = new Set(
          [...info.aliases, nameKey, domainKey].flatMap((k) => [
            ...(aliasIndex.get(k) ?? []),
          ]),
        )
        const matches =
          info.aliases
            .map((alias) =>
              [...(aliasIndex.get(alias) ?? [])].filter((id) => {
                const candidate = companies.get(id)!
                const other = identity(candidate)
                const type = alias.slice(info.scope.length).split(':', 1)[0]
                if (type === 'cnpj') return true
                if (candidate.cnpj && data.cnpj && candidate.cnpj !== data.cnpj)
                  return false
                if (other.city && info.city && other.city !== info.city)
                  return false
                if (other.state && info.state && other.state !== info.state)
                  return false
                if (
                  type === 'id' &&
                  other.name &&
                  info.name &&
                  other.name !== info.name &&
                  !(other.domain && other.domain === info.domain)
                )
                  return false
                if (
                  type === 'nome' &&
                  other.domain &&
                  info.domain &&
                  other.domain !== info.domain
                )
                  return false
                return true
              }),
            )
            .find((ids) => ids.length) ?? []
        let id = matches.length === 1 ? matches[0] : undefined
        if (id) {
          source.duplicates++
          companies.set(
            id,
            merge(companies.get(id)!, data, file, record, info.aliases),
          )
        } else {
          const base = info.aliases[0] ?? info.fallback
          id = base
          let suffix = 1
          while (companies.has(id)) id = base + '~' + ++suffix
          companies.set(id, {
            ...data,
            id,
            aliases: info.aliases,
            files: [file],
            originals: [{ file, record }],
            conflicts: {},
          })
        }
        if (info.name) addIndex(nameKey, id)
        if (info.domain) addIndex(domainKey, id)
        for (const alias of info.aliases) addIndex(alias, id)
        for (const other of related)
          if (other !== id) possible.add(JSON.stringify([id, other].sort()))
      }
      source.city = [...cities.entries()].sort((a, b) => b[1] - a[1])[0]?.[0]
      source.demo ||= source.valid > 0 && demos === source.valid
      sources.push(source)
    }
    const list = [...companies.values()]
    for (const c of list)
      c.aliases = c.aliases.filter((alias) => aliasIndex.get(alias)?.size === 1)
    return {
      companies: list,
      sources,
      possible: [...possible].map((v) => JSON.parse(v) as [string, string]),
    }
  }
}
