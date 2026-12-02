import { describe, expect, it } from 'vitest'
import type { StateStorage } from 'zustand/middleware'
import { backupSchema } from '../schemas/prospect'
import { createWorkspace, defaults } from '../stores/workspace'
import {
  effectiveOverlay,
  financialGoal,
  score,
  websiteStatus,
} from './business'
import { serialize, serializeBackup } from './export'
import { normalize, ProspectLoader, safeUrl } from './prospect-loader'

const fixture = (data: unknown) =>
  ProspectLoader.load({ 'sample.json': data }).companies[0]
function memory(): StateStorage {
  const data = new Map<string, string>()
  return {
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => {
      data.set(k, v)
    },
    removeItem: (k) => {
      data.delete(k)
    },
  }
}

describe('ProspectLoader', () => {
  it('descobre os três formatos e normaliza aliases, metadados e valores pt-BR', () => {
    const result = ProspectLoader.load({
      '/nested/a.json': {
        name: 'Áurea',
        website: 'a.example.com',
        priority: 'alta',
        custom: { raw: true },
      },
      '/nested/b.json': [
        { nome_empresa: 'Vale', falhas: [{ type: 'layout_antigo' }] },
      ],
      '/nested/c.json': {
        metadata: {
          municipio: 'Gravataí',
          estado: 'RS',
          data_pesquisa: '2026-12-02',
        },
        companies: [
          {
            empresa: 'Ponto',
            services: ['Novo site'],
            comercial: { ticket_estimado: 'R$ 2.500,25' },
          },
        ],
      },
    })
    expect(result.companies).toHaveLength(3)
    expect(result.companies[0]).toMatchObject({
      name: 'Áurea',
      website: 'https://a.example.com/',
      priority: 'Alta',
      extraData: { custom: { raw: true } },
    })
    expect(result.companies[1].issues[0].type).toBe('layout_desatualizado')
    expect(result.companies[2]).toMatchObject({
      city: 'Gravataí',
      state: 'RS',
      researchDate: '2026-12-02',
      ticket: 2500.25,
      opportunities: [{ service: 'Novo site' }],
    })
  })
  it('isola registros inválidos e preserva campos não informados', () => {
    const result = ProspectLoader.load({
      'fragments.json': [
        {},
        null,
        {
          name: 'Sol',
          commercial: { ticket: null },
          site: 'javascript:alert(1)',
        },
      ],
    })
    const c = result.companies[0]
    expect(result.sources[0]).toMatchObject({ valid: 1, invalid: 2 })
    expect(result.sources[0].errors).toHaveLength(2)
    expect(c.ticket).toBeUndefined()
    expect(c.situation).toBeUndefined()
    expect(websiteStatus(c, {})).toBe('Não verificado')
    expect(c.issues).toEqual([])
    expect(c.website).toBeUndefined()
    expect(normalize({ website: 'javascript:fake()' }).success).toBe(false)
    expect(safeUrl('https://user:password@example.com')).toBeUndefined()
    expect(safeUrl('data:text/html,hi')).toBeUndefined()
  })
  it('consolida CNPJ, preserva originais e dá precedência ao dado mais recente que foi verificado', () => {
    const docs = {
      'a.json': {
        id: 'alfa',
        cnpj: '12.345.678/0001-99',
        nome: 'Alfa',
        cidade: 'Taquara',
        situacao_empresa: 'ativa',
        data_pesquisa: '2026-08-01',
        problemas: [{ tipo: 'seo', evidencia: 'primeira' }],
      },
      'b.json': {
        cnpj: '12345678000199',
        nome: 'Alfa',
        cidade: 'Gravataí',
        situacao_empresa: 'nao_verificada',
        data_pesquisa: '2026-11-01',
        problemas: [{ tipo: 'seo', evidencia: 'segunda' }],
      },
    }
    const result = ProspectLoader.load(docs)
    expect(result.companies).toHaveLength(1)
    expect(result.companies[0]).toMatchObject({
      id: 'cnpj:12345678000199',
      city: 'Gravataí',
      situation: 'Ativa',
      files: ['a.json', 'b.json'],
      conflicts: { city: ['Taquara', 'Gravataí'] },
    })
    expect(result.companies[0].originals).toHaveLength(2)
    expect(result.companies[0].issues.map((p) => p.evidence)).toEqual([
      'primeira',
      'segunda',
    ])
    expect(result.sources[1].duplicates).toBe(1)
    expect(
      ProspectLoader.load({
        'b.json': docs['b.json'],
        'a.json': docs['a.json'],
      }).companies[0].id,
    ).toBe(result.companies[0].id)
  })
  it('sinaliza empresas diferentes com domínio compartilhado e isola dados demonstrativos', () => {
    const result = ProspectLoader.load({
      'file.json': [
        {
          id: 'compartilhado',
          nome: 'Casa Norte',
          cidade: 'Taquara',
          website: 'example.com/loja1',
        },
        {
          id: 'compartilhado',
          nome: 'Casa Sul',
          cidade: 'Gravataí',
          website: 'example.com/loja2',
        },
        {
          id: 'compartilhado',
          nome: 'Casa Norte',
          cidade: 'Taquara',
          website: 'example.com/loja1',
          demo: true,
        },
      ],
    })
    expect(result.companies).toHaveLength(3)
    expect(result.possible).toHaveLength(1)
    expect(result.companies[2].id).toMatch(/^demo:/)
    expect(result.companies[0].aliases).not.toContain('id:compartilhado')
  })
})

describe('Score', () => {
  it('separa cobertura e score, sem penalizar a ausência de dados', () => {
    const c = fixture({
      nome: 'Flores',
      cidades: ['Taquara'],
      problemas: [{ tipo: 'ssl', gravidade: 'alta' }],
      situacao_empresa: 'ativa',
    })
    const result = score(c)
    expect(result.coverage).toBe(35)
    expect(result.value).toBe(83)
    expect(result.automatic).toBe('Crítica')
    expect(score(c, { priority: 'Baixa' })).toMatchObject({
      priority: 'Baixa',
      automatic: 'Crítica',
    })
    expect(score(fixture({ id: 'x' }))).toMatchObject({
      coverage: 0,
      value: undefined,
      priority: undefined,
    })
  })
  it('avalia ausência de contato somente quando registrada', () => {
    const c = fixture({
      nome: 'Flores',
      problemas: [{ tipo: 'ssl', gravidade: 'alta' }],
    })
    expect(score(c).value).toBeUndefined()
    expect(
      score(c, {
        checks: { 'Contato comercial disponível': 'Não identificado' },
      }),
    ).toMatchObject({ coverage: 45, value: 53 })
  })
})

describe('Persistência e backup', () => {
  it('reidrata validações, notas, evidências e eventos em outra sessão', () => {
    const storage = memory()
    const c = fixture({ id: 'empresa-test' })
    const before = createWorkspace(storage)
    before
      .getState()
      .update(c, {
        validation: 'Validada',
        evidence: ['https://example.com/evidencia'],
        checks: { 'Empresa ainda está ativa': 'Confirmado' },
        notes: 'Ligação verificada',
      })
    before.getState().update(c, { stage: 'Pronto para contato' })
    const current = createWorkspace(storage)
    const overlay = effectiveOverlay(c, current.getState().data.overlays)
    expect(overlay).toMatchObject({
      validation: 'Validada',
      stage: 'Pronto para contato',
      notes: 'Ligação verificada',
    })
    expect(overlay.history?.map((h) => h.text)).toEqual([
      'Validação: Validada',
      'Etapa comercial: Identificado → Pronto para contato',
    ])
    expect(overlay.evidence).toHaveLength(1)
  })
  it('preserva a validação quando nova pesquisa introduz um identificador mais forte', () => {
    const a = { id: 'empresa-antiga', nome: 'Empresa local', cidade: 'Parobé' }
    const b = {
      cnpj: '12345678000199',
      nome: 'Empresa local',
      cidade: 'Parobé',
    }
    const initial = fixture(a)
    const store = createWorkspace(memory())
    store.getState().update(initial, { validation: 'Validada' })
    const consolidated = ProspectLoader.load({
      'antes.json': b,
      'posterior.json': a,
    }).companies[0]
    expect(consolidated.id).toBe('cnpj:12345678000199')
    expect(
      effectiveOverlay(consolidated, store.getState().data.overlays).validation,
    ).toBe('Validada')
  })
  it('exporta e restaura dados versionados e recusa backup inválido sem perder dados', () => {
    const c = fixture({ id: 'backup' })
    const original = createWorkspace(memory())
    original.getState().update(c, { validation: 'Em revisão', favorite: true })
    original
      .getState()
      .configure({
        theme: 'light',
        goal: { amount: 20000, start: '2026-12-01', end: '2026-12-15' },
      })
    const encoded = serializeBackup(original.getState().data)
    expect(backupSchema.safeParse(JSON.parse(encoded)).success).toBe(true)
    const restored = createWorkspace(memory())
    restored.getState().restoreBackup(JSON.parse(encoded))
    expect(restored.getState().data).toEqual(original.getState().data)
    expect(() =>
      restored.getState().restoreBackup({ version: 999, data: defaults() }),
    ).toThrow()
    expect(restored.getState().data.overlays[c.id].favorite).toBe(true)
  })
  it('exporta JSON, CSV UTF-8 resistente a fórmulas e Markdown legível', () => {
    const name = '=Fórmula "Sul"'
    const c = fixture({ name, cidade: 'Gravataí' })
    const rows = [{ company: c, overlay: { validation: 'Validada' as const } }]
    expect(JSON.parse(serialize(rows, 'JSON'))[0]).toMatchObject({
      empresa: name,
      validacao: 'Validada',
    })
    expect(serialize(rows, 'CSV')).toContain('"\'=Fórmula ""Sul"""')
    expect(serialize(rows, 'CSV').charCodeAt(0)).toBe(0xfeff)
    expect(serialize(rows, 'Markdown')).toContain('- Local: Gravataí')
  })
})

describe('Meta financeira', () => {
  const goal = { amount: 15000, start: '2026-12-01', end: '2026-12-15' }
  it('separa receita recebida, negócios fechados, valores potenciais e projeção', () => {
    const result = financialGoal(
      goal,
      [
        { stage: 'Fechado', closed: 4000, received: 1800 },
        { stage: 'Fechado', closed: 2000 },
        {
          stage: 'Fechado',
          closed: 10000,
          history: [
            {
              at: '2026-11-30T12:00:00.000Z',
              text: 'Etapa: Validado → Fechado',
            },
          ],
        },
        { stage: 'Em negociação', estimated: 5000 },
        { stage: 'Proposta enviada', proposal: 2500 },
      ],
      '2026-12-05',
    )
    expect(result).toMatchObject({
      closed: 6000,
      received: 1800,
      remaining: 9000,
      percent: 40,
      average: 3000,
      sales: 3,
      days: 11,
      negotiation: 5000,
      proposals: 2500,
      projection: 18000,
    })
  })
  it('preserva valores desconhecidos e não projeta sem amostra suficiente', () => {
    expect(financialGoal(goal, [], '2026-12-16')).toMatchObject({
      closed: undefined,
      received: undefined,
      remaining: 15000,
      days: 0,
      daily: undefined,
      projection: undefined,
    })
  })
})
