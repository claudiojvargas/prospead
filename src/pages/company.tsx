import { useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import {
  ArrowLeft,
  CheckCircle2,
  Clipboard,
  ExternalLink,
  FileJson,
  MessageSquareText,
  Star,
} from 'lucide-react'
import {
  Avatar,
  Badge,
  ContactLinks,
  Empty,
  Fields,
  Info,
  JsonCode,
  PanelHeader,
  Select,
  copyText,
} from '../components/ui'
import { ValidationForm } from '../components/validation-form'
import { SalesForm } from '../components/sales-form'
import { CompanyContact } from '../components/contacts/company-contact'
import { useProspects } from '../hooks/use-prospects'
import { category } from '../config/catalog'
import { priorities, type Priority } from '../schemas/prospect'
import {
  companyName,
  currency,
  dateLabel,
  formatKey,
  score,
  situationOf,
  stageOf,
  ticketOf,
  validationOf,
  websiteStatus,
} from '../services/business'
import { safeUrl } from '../services/prospect-loader'
import { useWorkspace } from '../stores/workspace'

const tabs = [
  'Visão geral',
  'Análise técnica',
  'Oportunidades comerciais',
  'Validação',
  'Contato',
  'Histórico',
  'Dados originais',
] as const
type Tab = (typeof tabs)[number]
function Reference({ value }: { value: string }) {
  const href = safeUrl(value)
  return href ? (
    <a className="inline-link" href={href} target="_blank" rel="noreferrer">
      {value} <ExternalLink size={12} />
    </a>
  ) : (
    <span>{value}</span>
  )
}
export default function CompanyPage() {
  const { id } = useParams()
  const { entries, data } = useProspects()
  const entry = entries.find(
    (e) => e.company.id === id || e.company.aliases.includes(id ?? ''),
  )
  const [params, setParams] = useSearchParams()
  const [previousTab, setPreviousTab] = useState<Tab>('Visão geral')
  const tab = params.get('aba') === 'contato' ? 'Contato' : previousTab
  const setTab = (next: Tab) => {
    setPreviousTab(next)
    if (next === 'Contato' || params.has('aba')) {
      const updated = new URLSearchParams(params)
      if (next === 'Contato') updated.set('aba', 'contato')
      else updated.delete('aba')
      setParams(updated, { replace: true })
    }
  }
  const [original, setOriginal] = useState(0)
  const [annotation, setAnnotation] = useState('')
  const [feedback, setFeedback] = useState('')
  const update = useWorkspace((s) => s.update)
  if (!entry)
    return (
      <div className="panel">
        <Empty
          title="Empresa não encontrada"
          action={
            <Link className="button" to="/empresas">
              Voltar para empresas
            </Link>
          }
        />
      </div>
    )
  const { company: c, overlay: o } = entry
  const summary = score(c, o, data.weights)
  const originalData = c.originals[original] ?? c.originals[0]
  const name = companyName(c)
  const history = [...(o.history ?? [])].reverse()
  return (
    <div className="page-stack">
      <Link className="back-link" to="/empresas">
        <ArrowLeft size={15} /> Empresas
      </Link>
      <section className="panel company-banner">
        <Avatar name={name} />
        <div>
          <h1>{name}</h1>
          <p>
            {[c.segment, c.city, c.state].filter(Boolean).join(' · ') ||
              'Empresa de prospecção'}
          </p>
        </div>
        <div className="actions company-banner-actions">
          <Badge>{validationOf(o)}</Badge>
          <Badge>{stageOf(o)}</Badge>
          <button
            className="button"
            onClick={() => update(c, { favorite: !o.favorite })}
          >
            <Star size={16} fill={o.favorite ? 'currentColor' : 'none'} />
            {o.favorite ? 'Favorita' : 'Favoritar'}
          </button>
        </div>
      </section>
      <div className="tabs" aria-label="Seções da empresa">
        {tabs.map((t) => (
          <button
            key={t}
            aria-pressed={t === tab}
            className={t === tab ? 'active' : ''}
            onClick={() => {
              setTab(t)
              setFeedback('')
            }}
          >
            {t === 'Contato' && (
              <MessageSquareText size={15} aria-hidden="true" />
            )}
            {t}
          </button>
        ))}
      </div>
      {tab === 'Visão geral' && (
        <div className="detail-grid">
          <section className="panel">
            <PanelHeader title="Informações empresariais" />
            <div className="panel-body stack">
              <Fields
                values={[
                  ['Razão social', c.legalName],
                  ['CNPJ', c.cnpj],
                  ['Segmento', c.segment],
                  [
                    'Município',
                    [c.city, c.state].filter(Boolean).join(' / ') || undefined,
                  ],
                  ['Endereço', c.address],
                  ['Situação', <Badge>{situationOf(c, o)}</Badge>],
                  ['Contato na empresa', c.contactPerson],
                  ['Telefone', c.phone],
                  ['WhatsApp', o.outreach?.whatsapp ?? c.whatsapp],
                  ['E-mail', c.email],
                  ['Data da pesquisa', dateLabel(c.researchDate)],
                ]}
              />
              <ContactLinks company={c} overlay={o} />
            </div>
          </section>
          <section className="panel">
            <PanelHeader title="Oportunidade e classificação" />
            <div className="panel-body stack">
              <Fields
                values={[
                  ['Ticket estimado', currency(ticketOf(c, o))],
                  [
                    'Score',
                    summary.value == null
                      ? 'Score não conclusivo'
                      : summary.value + ' / 100',
                  ],
                  ['Cobertura', summary.coverage + '%'],
                  ['Prioridade automática', summary.automatic],
                  ['Prioridade da pesquisa', c.priority],
                  ['Prioridade aplicada', <Badge>{summary.priority}</Badge>],
                  ['Serviço sugerido', c.opportunities[0]?.service],
                  ['Último evento', history[0]?.text],
                ]}
              />
              <div className="form-field">
                <span>Prioridade manual</span>
                <Select
                  label="Prioridade manual"
                  value={o.priority ?? ''}
                  options={priorities}
                  empty="Usar pesquisa ou score"
                  onChange={(v) =>
                    update(
                      c,
                      { priority: (v || undefined) as Priority | undefined },
                      v
                        ? 'Prioridade manual: ' + v
                        : 'Prioridade manual removida',
                    )
                  }
                />
              </div>
              <details>
                <summary>Como o score foi calculado</summary>
                <ul className="plain-list">
                  {summary.details.map((row) => (
                    <li key={row.label}>
                      <span>
                        {row.label} (peso {row.weight})
                      </span>
                      <strong>
                        {row.value == null ? 'Não verificado' : row.value + '%'}
                      </strong>
                    </li>
                  ))}
                </ul>
              </details>
              {c.notes && (
                <Info title="Observações da pesquisa">{c.notes}</Info>
              )}
            </div>
          </section>
        </div>
      )}
      {tab === 'Análise técnica' && (
        <div className="detail-grid">
          <section className="panel">
            <PanelHeader title="Métricas do site" />
            <div className="panel-body stack">
              <Fields
                values={[
                  ['Disponibilidade', websiteStatus(c, o)],
                  ...[
                    'status_http',
                    'tempo_resposta_ms',
                    'performance',
                    'quantidade_requisicoes',
                    'peso_pagina_kb',
                    'responsivo',
                    'seo',
                    'acessibilidade',
                    'boas_praticas',
                    'ssl',
                  ].map((k): [string, string | number] => [
                    formatKey(k),
                    typeof c.technical[k] === 'boolean'
                      ? c.technical[k]
                        ? 'Sim'
                        : 'Não'
                      : String(c.technical[k] ?? 'Não verificado'),
                  ]),
                  ['Tecnologias', c.technologies.join(', ') || 'Nenhuma'],
                ]}
              />
              {c.website && <Reference value={c.website} />}
            </div>
          </section>
          <section className="panel">
            <PanelHeader title="Problemas e evidências" />
            <div className="panel-body stack">
              {c.issues.length ? (
                c.issues.map((issue, i) => {
                  const [label, Icon, description] = category(issue.type)
                  return (
                    <article className="inset" key={i}>
                      <h3 title={description}>
                        <Icon size={17} />
                        {label}
                        {issue.severity && (
                          <Badge>{formatKey(issue.severity)}</Badge>
                        )}
                      </h3>
                      <p>{issue.description ?? '—'}</p>
                      {issue.evidence && (
                        <Reference value={issue.evidence} />
                      )}{' '}
                      {issue.source && <Reference value={issue.source} />}{' '}
                      {issue.date && (
                        <small className="muted"> {issue.date}</small>
                      )}
                    </article>
                  )
                })
              ) : (
                <Empty title="Nenhum problema registrado" />
              )}
              <h3>Fontes da pesquisa</h3>
              {c.sources.length ? (
                c.sources.map((s, i) => <Reference key={i} value={s} />)
              ) : (
                <small className="muted">Nenhuma fonte adicional</small>
              )}
            </div>
          </section>
        </div>
      )}
      {tab === 'Oportunidades comerciais' && (
        <div className="detail-grid">
          <section className="panel">
            <PanelHeader title="Serviços sugeridos" />
            <div className="panel-body stack">
              {c.opportunities.length ? (
                c.opportunities.map((op, i) => (
                  <article className="inset" key={i}>
                    <h3>{op.service}</h3>
                    <p>{op.description ?? '—'}</p>
                    <Fields
                      values={[
                        ['Problema relacionado', op.problem],
                        [
                          'Estimativa',
                          [
                            op.min == null ? null : currency(op.min),
                            op.max == null ? null : currency(op.max),
                          ]
                            .filter(Boolean)
                            .join(' – ') || undefined,
                        ],
                        ['Complexidade', op.complexity],
                      ]}
                    />
                  </article>
                ))
              ) : (
                <Empty title="Nenhuma oportunidade registrada" />
              )}
              <Fields
                values={[
                  ['Abordagem sugerida', c.approach],
                  [
                    'Probabilidade de fechamento',
                    c.probability == null ? undefined : c.probability + '%',
                  ],
                ]}
              />
            </div>
          </section>
          <section className="panel">
            <PanelHeader title="Dados comerciais" />
            <div className="panel-body">
              <SalesForm company={c} overlay={o} />
            </div>
          </section>
        </div>
      )}
      {tab === 'Validação' && (
        <section className="panel">
          <PanelHeader
            title="Checklist de validação"
            description={'Última validação: ' + dateLabel(o.validatedAt)}
          >
            <Badge>{validationOf(o)}</Badge>
          </PanelHeader>
          <div className="panel-body">
            <ValidationForm company={c} overlay={o} />
          </div>
        </section>
      )}
      {tab === 'Contato' && (
        <CompanyContact
          key={c.id}
          company={c}
          overlay={o}
          onValidation={() => setTab('Validação')}
        />
      )}
      {tab === 'Histórico' && (
        <section className="panel">
          <PanelHeader title="Histórico e próximos passos" />
          <div className="panel-body stack">
            <Fields
              values={[
                ['Primeiro contato', dateLabel(o.firstContact)],
                ['Último contato', dateLabel(o.lastContact)],
                ['Próximo follow-up', dateLabel(o.followUp)],
                ['Proposta', currency(o.proposal)],
              ]}
            />
            <form
              className="actions"
              onSubmit={(e) => {
                e.preventDefault()
                if (annotation.trim()) {
                  update(c, {}, annotation)
                  setAnnotation('')
                  setFeedback('Anotação registrada.')
                }
              }}
            >
              <input
                aria-label="Nova anotação"
                placeholder="Escreva uma anotação ou próxima ação"
                value={annotation}
                onChange={(e) => setAnnotation(e.target.value)}
              />
              <button className="button primary" disabled={!annotation.trim()}>
                Adicionar
              </button>
            </form>
            <span role="status">{feedback}</span>
            {history.length ? (
              <ul className="activity-list">
                {history.map((event, i) => (
                  <li key={i}>
                    <CheckCircle2 size={16} />
                    <div>
                      <strong>{event.text}</strong>
                      <small>
                        {new Date(event.at).toLocaleString('pt-BR')}
                      </small>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <Empty title="Nenhum evento registrado" />
            )}
          </div>
        </section>
      )}
      {tab === 'Dados originais' && (
        <section className="panel">
          <PanelHeader title="Dados originais" description={originalData.file}>
            <button
              className="button"
              onClick={() =>
                void copyText(JSON.stringify(originalData.record, null, 2))
                  .then(() => setFeedback('JSON copiado.'))
                  .catch(() =>
                    setFeedback('Não foi possível copiar o conteúdo.'),
                  )
              }
            >
              <Clipboard size={15} /> Copiar JSON
            </button>
          </PanelHeader>
          <div className="panel-body stack">
            {c.originals.length > 1 && (
              <label className="form-field">
                <span>Registro de origem</span>
                <select
                  value={original}
                  onChange={(e) => setOriginal(Number(e.target.value))}
                >
                  {c.originals.map((item, i) => (
                    <option value={i} key={i}>
                      {i + 1}. {item.file}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <span role="status">{feedback}</span>
            {Object.keys(c.conflicts).length > 0 && (
              <Info title="Informações conflitantes">
                <Fields
                  values={Object.entries(c.conflicts).map(([field, values]) => [
                    formatKey(field),
                    values.join(' / '),
                  ])}
                />
              </Info>
            )}
            <div className="json-wrap">
              <FileJson size={16} />
              <JsonCode value={originalData.record} />
            </div>
          </div>
        </section>
      )}
    </div>
  )
}
