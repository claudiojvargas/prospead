import { describe, expect, it } from 'vitest'
import { outreachTemplates } from '../config/outreach-templates'
import type { OutreachAction } from './outreach-history'
import { backupSchema, checklist, type Overlay } from '../schemas/prospect'
import { createWorkspace, defaults } from '../stores/workspace'
import { effectiveOverlay } from './business'
import {
  createDraft,
  generateMessage,
  outreachIssueId,
  outreachIssues,
  outreachValues,
  recommendTemplate,
  resolveVariables,
  templateById,
} from './outreach'
import { ProspectLoader } from './prospect-loader'
import { normalizeWhatsApp, whatsAppLink } from './whatsapp'

const companies = ProspectLoader.load({
  'example.json': [
    {
      id: 'vale',
      nome: 'Empresa Vale',
      telefone: '(51) 3333-1234',
      cidade: 'Taquara',
      comercial: { responsavel_empresa: 'Jéssica' },
      problemas: [
        {
          tipo: 'performance_ruim',
          gravidade: 'alta',
          descricao: 'O carregamento inicial está lento.',
        },
        { tipo: 'problemas_ssl', gravidade: 'critica' },
        { tipo: 'layout_desatualizado', gravidade: 'media' },
      ],
      oportunidades: [{ servico: 'Otimização', problema: 'performance_ruim' }],
    },
    { id: 'outra', nome: 'Outra empresa' },
  ],
}).companies
const [company, other] = companies

describe('Modelos da abordagem', () => {
  it('oferece 14 modelos únicos e mapeia os tipos do arquivo e do catálogo', () => {
    expect(new Set(outreachTemplates.map((t) => t.id)).size).toBe(14)
    const expected = {
      site_indisponivel: 'site_indisponivel',
      layout_desatualizado: 'layout_desatualizado',
      performance_ruim: 'baixa_performance',
      site_nao_responsivo: 'nao_responsivo',
      problemas_ssl: 'erro_ssl',
      links_quebrados: 'links_quebrados',
      falhas_atendimento: 'falha_atendimento',
      checkout_com_falhas: 'erro_checkout',
      problemas_seo: 'problemas_seo',
      ausencia_integracao: 'falha_integracao',
    }
    for (const [type, id] of Object.entries(expected)) {
      const [issue] = outreachIssues({ ...company, issues: [{ type }] }, {})
      expect(recommendTemplate({ ...issue, verified: true }).id).toBe(id)
    }
  })

  it('prioriza verificações por problema e gravidade, conserva a escolha manual e respeita uma revisão negativa', () => {
    const id = outreachIssueId(company.issues[1])
    const overlay: Overlay = {
      checks: { [checklist[2]]: 'Confirmado', [checklist[4]]: 'Confirmado' },
      issueReviews: { [id]: { confirmed: true, at: '2026-12-03T12:00:00Z' } },
    }
    const issues = outreachIssues(company, overlay)
    expect(recommendTemplate(issues[0]).id).toBe('erro_ssl')
    const manual = issues.find(
      ({ issue }) => issue.type === 'layout_desatualizado',
    )
    expect(recommendTemplate(manual).id).toBe('layout_desatualizado')
    expect(
      issues.find(({ issue }) => issue.type === 'performance_ruim')?.opportunity
        ?.service,
    ).toBe('Otimização')

    overlay.issueReviews![id].confirmed = false
    expect(recommendTemplate(outreachIssues(company, overlay)[0]).id).toBe(
      'baixa_performance',
    )
  })

  it('não atribui verificação técnica a partir da validação geral e gera texto consultivo para modelo incompatível', () => {
    const [issue] = outreachIssues(company, { validation: 'Validada' })
    expect(recommendTemplate(issue).id).toBe('abordagem_consultiva')
    const result = generateMessage(templateById('erro_ssl')!, company, issue)
    expect(result).toContain('Olá, Jéssica')
    expect(result).toContain('Empresa Vale')
    expect(result).not.toMatch(/certificado|identifiquei/)
    expect(outreachValues(company, issue).problema).toBeUndefined()
  })

  it('resolve dados da empresa e sinaliza variáveis ausentes ou desconhecidas', () => {
    const vars = outreachValues(company, undefined, 'Ana')
    const result = resolveVariables(
      'Olá, {{ responsavel }}!\n{{cidade}} / {{estado}} · {{nome_remetente}}\n{{desconhecida}}',
      vars,
    )
    expect(result.text).toBe(
      'Olá, Jéssica!\nTaquara / {{estado}} · Ana\n{{desconhecida}}',
    )
    expect(result.unresolved).toEqual(['estado', 'desconhecida'])
    expect(resolveVariables('{{toString}}', vars).unresolved).toEqual([
      'toString',
    ])
  })
})

describe('Link do WhatsApp', () => {
  it('normaliza números nacionais e internacionais e valida sem truncar', () => {
    expect(normalizeWhatsApp('(51) 99999-1234')).toBe('5551999991234')
    expect(normalizeWhatsApp('51 3333.1234')).toBe('555133331234')
    expect(normalizeWhatsApp('55 51 99999-1234')).toBe('5551999991234')
    expect(normalizeWhatsApp('+1 (212) 555-1234')).toBe('12125551234')
    expect(normalizeWhatsApp('0044 20 7123 4567')).toBe('442071234567')
    for (const invalid of [
      '123',
      '519999123',
      '+55 00 99999-1111',
      '51 88888-1111',
      '51 99999-1111 ramal 2',
      '+1234567890123456',
    ])
      expect(normalizeWhatsApp(invalid)).toBeUndefined()
  })

  it('codifica acentos, emojis, parâmetros e quebras e bloqueia mensagens incompletas', () => {
    const message = 'Olá, João! 👋\n\nVocê viu C&A?'
    const url = new URL(whatsAppLink('51 99999-1234', message)!)
    expect(url.pathname).toBe('/5551999991234')
    expect(url.searchParams.get('text')).toBe(message)
    expect(whatsAppLink('51 99999-1234', 'Olá {{cidade}}')).toBeUndefined()
    expect(whatsAppLink('51 99999-1234', ' ')).toBeUndefined()
  })
})

describe('Rascunhos e histórico', () => {
  function stored() {
    const data = new Map<string, string>()
    return {
      data,
      storage: {
        getItem: (key: string) => data.get(key) ?? null,
        setItem: (key: string, value: string) => {
          data.set(key, value)
        },
        removeItem: (key: string) => {
          data.delete(key)
        },
      },
    }
  }

  it('retoma rascunhos por empresa e inclui histórico e validação no backup', () => {
    const { storage } = stored()
    const store = createWorkspace(storage)
    const draft = createDraft(templateById('personalizada')!, company)
    const message = 'Bom dia!\nQual o melhor horário para você?'
    const opened: OutreachAction = {
      type: 'open',
      draft: { ...draft, text: message, edited: true },
      templateName: 'Mensagem personalizada',
      number: '5551999991234',
      message,
    }
    const send = (action: OutreachAction) =>
      store.getState().updateOutreach(company, action)
    const read = () => effectiveOverlay(company, store.getState().data.overlays)
    send({ type: 'draft', draft: opened.draft })
    send({ type: 'draft-status', draft: opened.draft, status: 'savedAt' })
    send(opened)
    send(opened)
    expect(read().stage).toBeUndefined()
    expect(read().lastContact).toBeUndefined()
    expect(read().outreach?.interactions).toHaveLength(1)
    const id = read().outreach!.interactions![0].id

    send({ type: 'response', id })
    expect(read().outreach?.interactions?.[0].responseAt).toBeUndefined()
    send({ type: 'confirm', id, followUp: '2026-12-08' })
    send({ type: 'confirm', id, followUp: '2026-12-09' })
    send({ type: 'response', id })
    send({ type: 'notes', id, notes: 'Pediu detalhes.' })
    expect(read()).toMatchObject({
      stage: 'Contato realizado',
      followUp: '2026-12-08',
      channel: 'WhatsApp',
    })
    expect(read().firstContact).toMatch(/^\d{4}-\d{2}-\d{2}$/)
    expect(
      read()
        .history?.map((event) => event.text)
        .filter((text) => text === 'Contato registrado'),
    ).toHaveLength(1)
    expect(read().outreach?.interactions?.[0]).toMatchObject({
      message,
      notes: 'Pediu detalhes.',
      responseAt: expect.any(String),
    })

    const reused = {
      ...opened.draft,
      id: crypto.randomUUID(),
      text: 'Novo texto',
    }
    send({ type: 'draft', draft: reused })
    send({ type: 'draft-status', draft: opened.draft, status: 'copiedAt' })
    expect(read().outreach?.interactions?.[0].message).toBe(message)
    const restored = createWorkspace(storage)
    expect(
      effectiveOverlay(company, restored.getState().data.overlays).outreach
        ?.draft,
    ).toMatchObject({ text: 'Novo texto' })
    expect(
      effectiveOverlay(other, restored.getState().data.overlays).outreach,
    ).toBeUndefined()
    expect(
      backupSchema.parse(
        JSON.parse(JSON.stringify(store.getState().exportBackup())),
      ).data.overlays[company.id],
    ).toEqual(JSON.parse(JSON.stringify(read())))
  })

  it('preserva o código internacional ao salvar e abrir uma conversa', () => {
    const { storage } = stored()
    const store = createWorkspace(storage)
    store
      .getState()
      .updateOutreach(company, {
        type: 'whatsapp',
        number: '+1 (212) 555-1234',
      })
    const read = () => effectiveOverlay(company, store.getState().data.overlays)
    const number = read().outreach?.whatsapp
    expect(number).toBe('+12125551234')
    expect(whatsAppLink(number)).toBe('https://wa.me/12125551234')
    const draft = createDraft(templateById('abordagem_consultiva')!, company)
    store
      .getState()
      .updateOutreach(company, {
        type: 'open',
        draft,
        number: number!,
        message: draft.text,
        templateName: 'Consultiva',
      })
    expect(read().outreach?.interactions?.[0].number).toBe('12125551234')
  })

  it('preserva um estágio comercial já avançado e abre dados e backups da marca anterior', () => {
    const { data, storage } = stored()
    const previous = {
      ...defaults(),
      overlays: { [company.id]: { stage: 'Em negociação' } },
    }
    data.set(
      'prospecthub-workspace',
      JSON.stringify({ state: { data: previous }, version: 1 }),
    )
    const store = createWorkspace(storage)
    const read = () => effectiveOverlay(company, store.getState().data.overlays)
    expect(read().stage).toBe('Em negociação')
    const draft = createDraft(templateById('abordagem_consultiva')!, company)
    store.getState().updateOutreach(company, {
      type: 'open',
      draft,
      number: '5551999991234',
      message: draft.text,
      templateName: 'Consultiva',
    })
    store.getState().updateOutreach(company, {
      type: 'confirm',
      id: read().outreach!.interactions![0].id,
    })
    expect(read().stage).toBe('Em negociação')
    expect(data.has('prospead-workspace')).toBe(true)
    store.getState().restoreBackup({ version: 1, data: previous })
    expect(read().stage).toBe('Em negociação')
  })
})
