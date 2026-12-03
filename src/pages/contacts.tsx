import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Clipboard,
  ExternalLink,
  MessageSquareText,
  Search,
} from 'lucide-react'
import {
  Badge,
  CompanyLink,
  ContactLinks,
  Empty,
  Info,
  Modal,
  PanelHeader,
  SectionHeader,
  Select,
  copyText,
} from '../components/ui'
import { category } from '../config/catalog'
import { useProspects } from '../hooks/use-prospects'
import {
  companyName,
  contactLinks,
  dateLabel,
  score,
  stageOf,
} from '../services/business'
import { key } from '../services/prospect-loader'
import { useWorkspace } from '../stores/workspace'
import { resolveVariables } from '../services/outreach'

const buckets = [
  'Prontas para contato',
  'Alta prioridade',
  'Não contatadas',
  'Follow-ups pendentes',
  'Aguardando resposta',
  'Propostas enviadas',
  'Todas',
] as const
export default function Contacts() {
  const { entries, data } = useProspects()
  const configure = useWorkspace((s) => s.configure)
  const [tab, setTab] = useState<(typeof buckets)[number]>(
    'Prontas para contato',
  )
  const [query, setQuery] = useState('')
  const [selected, setSelected] = useState<string>()
  const [template, setTemplate] = useState('Abordagem inicial')
  const [channel, setChannel] = useState('WhatsApp')
  const [status, setStatus] = useState('')
  const chosen = entries.find((e) => e.company.id === selected)
  const filter = (
    e: (typeof entries)[number],
    bucket: (typeof buckets)[number],
  ) => {
    const s = stageOf(e.overlay)
    const priority = score(e.company, e.overlay, data.weights).priority
    if (bucket === 'Prontas para contato') return s === 'Pronto para contato'
    if (bucket === 'Alta prioridade')
      return priority === 'Alta' || priority === 'Crítica'
    if (bucket === 'Não contatadas')
      return (
        !e.overlay.firstContact &&
        [
          'Identificado',
          'Aguardando validação',
          'Validado',
          'Pronto para contato',
        ].includes(s)
      )
    if (bucket === 'Follow-ups pendentes')
      return (
        !!e.overlay.followUp &&
        !['Fechado', 'Perdido', 'Descartado'].includes(s)
      )
    if (bucket === 'Aguardando resposta') return s === bucket
    if (bucket === 'Propostas enviadas') return s === 'Proposta enviada'
    return true
  }
  const rows = entries.filter(
    (e) =>
      filter(e, tab) &&
      key(
        [companyName(e.company), e.company.city, e.company.segment].join(' '),
      ).includes(key(query)),
  )
  const vars: Record<string, string | undefined> = chosen
    ? {
        empresa: companyName(chosen.company),
        cidade: chosen.company.city,
        problema: chosen.company.issues[0]
          ? category(chosen.company.issues[0].type)[0]
          : undefined,
        solucao: chosen.company.opportunities[0]?.service,
      }
    : {}
  const channels = chosen
    ? contactLinks(chosen.company, chosen.overlay).filter(
        (l) => !['Site', 'Google Maps'].includes(l.label),
      )
    : []
  const href =
    channels.find((l) => l.label === channel)?.url ?? channels[0]?.url
  const raw = data.templates[template] ?? ''
  const { text: message, unresolved } = resolveVariables(raw, vars)
  return (
    <div className="page-stack">
      <SectionHeader
        title="Contatos"
        description="Prepare abordagens comerciais, acompanhe respostas e organize follow-ups."
      />
      <div className="tabs">
        {buckets.map((b) => (
          <button
            className={tab === b ? 'active' : ''}
            aria-pressed={tab === b}
            key={b}
            onClick={() => setTab(b)}
          >
            {b} <small>{entries.filter((e) => filter(e, b)).length}</small>
          </button>
        ))}
      </div>
      <section className="panel">
        <PanelHeader title={tab}>
          <div className="search-field">
            <Search size={16} />
            <input
              aria-label="Buscar contato"
              placeholder="Buscar empresa…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
        </PanelHeader>
        {rows.length ? (
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Empresa</th>
                  <th>Prioridade</th>
                  <th>Etapa</th>
                  <th>Follow-up</th>
                  <th>Contatos</th>
                  <th>Ações</th>
                </tr>
              </thead>
              <tbody>
                {rows.map(({ company, overlay }) => (
                  <tr key={company.id}>
                    <td>
                      <CompanyLink company={company} subtitle={company.city} />
                    </td>
                    <td>
                      <Badge>
                        {score(company, overlay, data.weights).priority}
                      </Badge>
                    </td>
                    <td>
                      <Badge>{stageOf(overlay)}</Badge>
                    </td>
                    <td>{dateLabel(overlay.followUp)}</td>
                    <td>
                      <ContactLinks
                        company={company}
                        overlay={overlay}
                        compact
                      />
                    </td>
                    <td>
                      <div className="actions">
                        <Link
                          className="button"
                          to={
                            '/empresas/' +
                            encodeURIComponent(company.id) +
                            '?aba=contato'
                          }
                        >
                          <MessageSquareText size={15} /> Preparar mensagem
                        </Link>
                        <button
                          className="button"
                          onClick={() => {
                            setSelected(company.id)
                            setStatus('')
                          }}
                        >
                          Modelos rápidos
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <Empty
            title="Nenhuma empresa nesta lista"
            text="As empresas aparecem de acordo com sua prioridade e etapa comercial."
          />
        )}
      </section>
      {chosen && (
        <Modal
          title={'Mensagem · ' + companyName(chosen.company)}
          close={() => setSelected(undefined)}
        >
          <div className="stack">
            <label className="form-field">
              <span>Modelo</span>
              <Select
                label="Modelo"
                value={template}
                options={Object.keys(data.templates)}
                onChange={(v) => {
                  setTemplate(v)
                  setStatus('')
                }}
              />
            </label>
            <label className="form-field">
              <span>Editar modelo</span>
              <textarea
                rows={4}
                value={raw}
                onChange={(e) =>
                  configure({
                    templates: {
                      ...data.templates,
                      [template]: e.target.value,
                    },
                  })
                }
              />
            </label>
            <Info title="Variáveis disponíveis">
              {'{{empresa}}, {{cidade}}, {{problema}} e {{solucao}}.'}
            </Info>
            <label className="form-field">
              <span>Prévia da mensagem</span>
              <textarea rows={4} readOnly value={message} />
            </label>
            {unresolved.length > 0 && (
              <p className="muted">
                Substitua as variáveis que ficaram sem dados antes de usar a
                mensagem.
              </p>
            )}
            <div className="actions wrap">
              <button
                className="button primary"
                disabled={!message.trim() || unresolved.length > 0}
                onClick={() =>
                  void copyText(message)
                    .then(() => setStatus('Mensagem copiada.'))
                    .catch(() => setStatus('Não foi possível copiar.'))
                }
              >
                <Clipboard size={15} /> Copiar mensagem
              </button>
              {href && (
                <>
                  <Select
                    label="Canal de contato"
                    value={
                      channels.find((l) => l.label === channel)?.label ??
                      channels[0].label
                    }
                    options={channels.map((l) => l.label)}
                    onChange={setChannel}
                  />
                  <a
                    className="button"
                    href={href}
                    target="_blank"
                    rel="noreferrer"
                  >
                    <ExternalLink size={15} /> Abrir canal
                  </a>
                </>
              )}
            </div>
            <span role="status">{status}</span>
          </div>
        </Modal>
      )}
    </div>
  )
}
