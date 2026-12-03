import { useMemo, useState, type ReactNode } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  ArrowDown,
  ArrowUp,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Columns3,
  Filter,
  LayoutGrid,
  List,
  Search,
  Star,
  X,
} from 'lucide-react'
import {
  Badge,
  CompanyLink,
  ContactLinks,
  Empty,
  IconButton,
  Modal,
  SectionHeader,
  Select,
} from '../components/ui'
import { ExportButton } from '../components/export-button'
import { useProspects, type Entry } from '../hooks/use-prospects'
import { useWorkspace } from '../stores/workspace'
import { category } from '../config/catalog'
import {
  priorities,
  stages,
  validations,
  type Overlay,
} from '../schemas/prospect'
import {
  companyName,
  contactLinks,
  currency,
  score,
  situationOf,
  stageOf,
  ticketOf,
  validationOf,
  websiteStatus,
} from '../services/business'
import { key } from '../services/prospect-loader'

const filename = (path: string) => path.replace('/src/data/prospects/', '')
const columns = [
  'Empresa',
  'Segmento',
  'Cidade',
  'Situação',
  'Status do site',
  'Problema principal',
  'Problemas',
  'Prioridade',
  'Score',
  'Ticket estimado',
  'Validação',
  'Etapa comercial',
  'Ações',
]
const labels: Record<string, string> = {
  cidade: 'Cidade',
  segmento: 'Segmento',
  situacao: 'Situação empresarial',
  problema: 'Problema identificado',
  site: 'Status do site',
  prioridade: 'Prioridade',
  validacao: 'Status da validação',
  etapa: 'Etapa comercial',
  contato: 'Disponibilidade de contato',
  fonte: 'Arquivo de origem',
}
const unique = (values: string[]) =>
  [...new Set(values)].sort((a, b) => a.localeCompare(b, 'pt-BR'))
const contact = (e: Entry) =>
  contactLinks(e.company, e.overlay).some((l) =>
    [
      'Telefone',
      'E-mail',
      'WhatsApp',
      'Instagram',
      'LinkedIn',
      'Facebook',
    ].includes(l.label),
  )
type Row = Entry & {
  metrics: ReturnType<typeof score>
  rank: [string, number][]
  ticket?: number
  search: string
}
function cells(row: Row): Record<string, string | number | undefined> {
  const { company: c, overlay: o, metrics, ticket } = row
  return {
    Empresa: companyName(c),
    Segmento: c.segment,
    Cidade: c.city,
    Situação: situationOf(c, o),
    'Status do site': websiteStatus(c, o),
    'Problema principal': row.rank[0] ? category(row.rank[0][0])[0] : 'Nenhum',
    Problemas: c.issues.length,
    Prioridade: metrics.priority,
    Score: metrics.value,
    'Ticket estimado': ticket,
    Validação: validationOf(o),
    'Etapa comercial': stageOf(o),
  }
}
export default function Companies() {
  const { entries, data } = useProspects()
  const configure = useWorkspace((s) => s.configure)
  const update = useWorkspace((s) => s.update)
  const bulk = useWorkspace((s) => s.bulkUpdate)
  const [params, setParams] = useSearchParams()
  const [pageState, setPage] = useState({ page: 1, query: '' })
  const [sort, setSort] = useState({ column: '', asc: true })
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [filterOpen, setFilterOpen] = useState(false)
  const [showColumns, setShowColumns] = useState(false)
  const [bulkOpen, setBulkOpen] = useState(false)
  const [bulkValues, setBulk] = useState<Partial<Overlay>>({})
  const active = data.columns.length
    ? columns.filter((c) => data.columns.includes(c))
    : columns
  const rows: Row[] = useMemo(
    () =>
      entries.map((e) => {
        const { company: c, overlay: o } = e
        const severity: Record<string, number> = {
          critica: 4,
          alta: 3,
          media: 2,
          baixa: 1,
        }
        return {
          ...e,
          metrics: score(c, o, data.weights),
          ticket: ticketOf(c, o),
          rank: c.issues
            .map(
              (i) =>
                [i.type, severity[key(i.severity ?? '')] ?? 0] as [
                  string,
                  number,
                ],
            )
            .sort((a, b) => b[1] - a[1]),
          search: key(
            [
              companyName(c),
              c.legalName,
              c.city,
              c.segment,
              c.cnpj,
              c.email,
              c.website,
              c.phone,
              c.whatsapp,
            ].join(' '),
          ),
        }
      }),
    [entries, data.weights],
  )
  const options = useMemo(
    () => ({
      cidade: unique(rows.flatMap((e) => e.company.city ?? [])),
      segmento: unique(rows.flatMap((e) => e.company.segment ?? [])),
      situacao: ['Ativa', 'Inativa', 'Não verificada'],
      problema: unique(
        rows.flatMap((e) => e.company.issues.map((i) => category(i.type)[0])),
      ),
      site: unique(rows.map((e) => websiteStatus(e.company, e.overlay))),
      prioridade: ['alta-critica', ...priorities],
      validacao: validations,
      etapa: stages,
      contato: ['Com contato', 'Sem contato'],
      fonte: unique(rows.flatMap((e) => e.company.files.map(filename))),
    }),
    [rows],
  )
  const query = params.toString()
  const filtered = useMemo(() => {
    const q = new URLSearchParams(query)
    const filter = (value: string | undefined, field: string) =>
      !q.get(field) || value === q.get(field)
    const range = (value: number | undefined, min: string, max: string) =>
      (!q.get(min) && !q.get(max)) ||
      (value != null &&
        (!q.get(min) || value >= Number(q.get(min))) &&
        (!q.get(max) || value <= Number(q.get(max))))
    const result = rows.filter(
      (e) =>
        e.search.includes(key(q.get('q') ?? '')) &&
        filter(e.company.city, 'cidade') &&
        filter(e.company.segment, 'segmento') &&
        filter(situationOf(e.company, e.overlay), 'situacao') &&
        filter(websiteStatus(e.company, e.overlay), 'site') &&
        (!q.get('problema') ||
          e.company.issues.some(
            (i) => category(i.type)[0] === q.get('problema'),
          )) &&
        (q.get('prioridade') === 'alta-critica'
          ? e.metrics.priority === 'Alta' || e.metrics.priority === 'Crítica'
          : filter(e.metrics.priority, 'prioridade')) &&
        filter(validationOf(e.overlay), 'validacao') &&
        filter(stageOf(e.overlay), 'etapa') &&
        filter(contact(e) ? 'Com contato' : 'Sem contato', 'contato') &&
        (!q.get('fonte') ||
          e.company.files.some((f) => filename(f) === q.get('fonte'))) &&
        range(e.ticket, 'ticketMin', 'ticketMax') &&
        range(e.metrics.value, 'scoreMin', 'scoreMax') &&
        (!q.get('favoritos') || e.overlay.favorite),
    )
    if (!sort.column) return result
    return result.sort((a, b) => {
      const x = cells(a)[sort.column],
        y = cells(b)[sort.column]
      if (x == null || y == null)
        return x == null && y == null ? 0 : x == null ? 1 : -1
      return (
        (sort.asc ? 1 : -1) *
        (typeof x === 'number' && typeof y === 'number'
          ? x - y
          : String(x).localeCompare(String(y), 'pt-BR'))
      )
    })
  }, [rows, query, sort])
  const pages = Math.max(1, Math.ceil(filtered.length / data.pageSize))
  const page = pageState.query === query ? Math.min(pageState.page, pages) : 1
  const pageRows = filtered.slice(
    (page - 1) * data.pageSize,
    page * data.pageSize,
  )
  const chosen = rows.filter((e) => selected.has(e.company.id))
  const allPage =
    pageRows.length > 0 && pageRows.every((e) => selected.has(e.company.id))
  const activeCount = [...params.keys()].filter((k) => k !== 'q').length
  const setParam = (k: string, v: string) =>
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        if (v) next.set(k, v)
        else next.delete(k)
        return next
      },
      { replace: true },
    )
  const toggle = (id: string) =>
    setSelected((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  function content(row: Row, column: string): ReactNode {
    const { company: c, overlay: o, metrics, ticket } = row
    if (column === 'Empresa')
      return <CompanyLink company={c} subtitle={c.cnpj} />
    if (column === 'Ações')
      return (
        <div className="actions">
          <ContactLinks company={c} overlay={o} compact />
          <IconButton
            label={o.favorite ? 'Remover favorito' : 'Marcar favorito'}
            onClick={() => update(c, { favorite: !o.favorite })}
          >
            <Star size={15} fill={o.favorite ? 'currentColor' : 'none'} />
          </IconButton>
          <Link
            className="icon-button"
            aria-label="Abrir detalhes"
            to={'/empresas/' + encodeURIComponent(c.id)}
          >
            <ArrowUpRight size={15} />
          </Link>
        </div>
      )
    if (column === 'Score')
      return (
        <span title={'Cobertura: ' + metrics.coverage + '%'}>
          {metrics.value ?? 'Não conclusivo'}
        </span>
      )
    if (column === 'Ticket estimado') return currency(ticket)
    const value = cells(row)[column]
    return [
      'Situação',
      'Status do site',
      'Prioridade',
      'Validação',
      'Etapa comercial',
    ].includes(column) ? (
      <Badge>{value}</Badge>
    ) : (
      (value ?? '—')
    )
  }
  return (
    <div className="page-stack">
      <SectionHeader
        title="Empresas"
        description="Pesquise, organize e acompanhe as empresas mapeadas."
      >
        <ExportButton
          entries={chosen.length ? chosen : filtered}
          label={chosen.length ? 'Exportar seleção' : 'Exportar'}
        />
      </SectionHeader>
      <section className="panel">
        <div className="table-toolbar">
          <div className="search-field">
            <Search size={16} />
            <input
              aria-label="Buscar empresa"
              placeholder="Buscar empresas…"
              value={params.get('q') ?? ''}
              onChange={(e) => setParam('q', e.target.value)}
            />
          </div>
          <button
            className={'button ' + (activeCount ? 'selected' : '')}
            onClick={() => setFilterOpen(!filterOpen)}
            aria-expanded={filterOpen}
          >
            <Filter size={15} /> Filtros{' '}
            {activeCount > 0 && (
              <span className="count-chip">{activeCount}</span>
            )}
          </button>
          <button
            className={'button ' + (params.has('favoritos') ? 'selected' : '')}
            onClick={() =>
              setParam('favoritos', params.has('favoritos') ? '' : '1')
            }
          >
            <Star size={15} /> Favoritos
          </button>
          <div className="toolbar-end actions">
            <IconButton
              label="Exibir ou ocultar colunas"
              onClick={() => setShowColumns(true)}
            >
              <Columns3 size={17} />
            </IconButton>
            <div className="segmented">
              <IconButton
                label="Tabela"
                className={data.view === 'table' ? 'active' : ''}
                onClick={() => configure({ view: 'table' })}
              >
                <List size={17} />
              </IconButton>
              <IconButton
                label="Cards"
                className={data.view === 'cards' ? 'active' : ''}
                onClick={() => configure({ view: 'cards' })}
              >
                <LayoutGrid size={16} />
              </IconButton>
            </div>
          </div>
        </div>
        {filterOpen && (
          <div className="filter-grid">
            {Object.entries(options).map(([name, opts]) => (
              <label className="form-field" key={name}>
                <span>{labels[name]}</span>
                <select
                  value={params.get(name) ?? ''}
                  onChange={(e) => setParam(name, e.target.value)}
                >
                  <option value="">Todos</option>
                  {opts.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt === 'alta-critica' ? 'Alta ou crítica' : opt}
                    </option>
                  ))}
                </select>
              </label>
            ))}
            {(
              [
                ['ticketMin', 'Ticket mínimo'],
                ['ticketMax', 'Ticket máximo'],
                ['scoreMin', 'Score mínimo'],
                ['scoreMax', 'Score máximo'],
              ] as const
            ).map(([name, label]) => (
              <label key={name} className="form-field">
                <span>{label}</span>
                <input
                  type="number"
                  min={0}
                  max={name.startsWith('score') ? 100 : undefined}
                  value={params.get(name) ?? ''}
                  onChange={(e) => setParam(name, e.target.value)}
                />
              </label>
            ))}
            <button
              className="button"
              onClick={() =>
                setParams(params.has('q') ? { q: params.get('q')! } : {})
              }
            >
              <X size={15} /> Limpar filtros
            </button>
          </div>
        )}
        {!!chosen.length && (
          <div className="selection-bar">
            <strong>{chosen.length} selecionadas</strong>
            <button
              className="button"
              onClick={() => {
                setBulk({})
                setBulkOpen(true)
              }}
            >
              Alterar status
            </button>
            <button
              className="text-button"
              onClick={() => setSelected(new Set())}
            >
              Limpar seleção
            </button>
          </div>
        )}
        {!filtered.length ? (
          <Empty
            text="Altere os filtros ou adicione registros nas fontes de dados."
            action={
              <Link className="button" to="/fontes">
                Ver fontes
              </Link>
            }
          />
        ) : data.view === 'cards' ? (
          <div className="company-cards">
            {pageRows.map((row) => (
              <article className="panel company-card" key={row.company.id}>
                <div className="inline-between">
                  <CompanyLink
                    company={row.company}
                    subtitle={[row.company.city, row.company.segment]
                      .filter(Boolean)
                      .join(' · ')}
                  />
                  <input
                    type="checkbox"
                    aria-label={'Selecionar ' + companyName(row.company)}
                    checked={selected.has(row.company.id)}
                    onChange={() => toggle(row.company.id)}
                  />
                </div>
                <div className="actions">
                  <Badge>{row.metrics.priority}</Badge>
                  <Badge>{validationOf(row.overlay)}</Badge>
                </div>
                <div className="inline-between">
                  <span>{currency(row.ticket)}</span>
                  <Badge>{stageOf(row.overlay)}</Badge>
                </div>
                {content(row, 'Ações')}
              </article>
            ))}
          </div>
        ) : (
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>
                    <input
                      aria-label="Selecionar página"
                      type="checkbox"
                      checked={allPage}
                      onChange={() =>
                        setSelected((prev) => {
                          const next = new Set(prev)
                          for (const row of pageRows) {
                            if (allPage) next.delete(row.company.id)
                            else next.add(row.company.id)
                          }
                          return next
                        })
                      }
                    />
                  </th>
                  {active.map((col) => (
                    <th
                      key={col}
                      aria-sort={
                        col === sort.column
                          ? sort.asc
                            ? 'ascending'
                            : 'descending'
                          : undefined
                      }
                    >
                      {col === 'Ações' ? (
                        col
                      ) : (
                        <button
                          className="sort-button"
                          onClick={() =>
                            setSort((s) => ({
                              column: col,
                              asc: s.column !== col || !s.asc,
                            }))
                          }
                        >
                          {col}
                          {col === sort.column &&
                            (sort.asc ? (
                              <ArrowUp size={12} />
                            ) : (
                              <ArrowDown size={12} />
                            ))}
                        </button>
                      )}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {pageRows.map((row) => (
                  <tr key={row.company.id}>
                    <td>
                      <input
                        type="checkbox"
                        aria-label={'Selecionar ' + companyName(row.company)}
                        checked={selected.has(row.company.id)}
                        onChange={() => toggle(row.company.id)}
                      />
                    </td>
                    {active.map((col) => (
                      <td key={col}>{content(row, col)}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <div className="pagination">
          <span>
            {filtered.length
              ? `${(page - 1) * data.pageSize + 1}–${Math.min(page * data.pageSize, filtered.length)} de ${filtered.length} empresas`
              : '0 empresas'}
          </span>
          <div className="actions">
            <Select
              label="Registros por página"
              value={String(data.pageSize)}
              options={['5', '10', '25', '50', '100']}
              onChange={(v) => {
                configure({ pageSize: Number(v) })
                setPage({ page: 1, query })
              }}
            />
            <IconButton
              label="Página anterior"
              disabled={page <= 1}
              onClick={() => setPage({ page: page - 1, query })}
            >
              <ChevronLeft size={17} />
            </IconButton>
            <span>
              {page} / {pages}
            </span>
            <IconButton
              label="Próxima página"
              disabled={page >= pages}
              onClick={() => setPage({ page: page + 1, query })}
            >
              <ChevronRight size={17} />
            </IconButton>
          </div>
        </div>
      </section>
      {showColumns && (
        <Modal title="Colunas da tabela" close={() => setShowColumns(false)}>
          <div className="filter-grid">
            {columns.map((col) => (
              <label className="checkbox-label" key={col}>
                <input
                  type="checkbox"
                  checked={active.includes(col)}
                  disabled={col === 'Empresa'}
                  onChange={() =>
                    configure({
                      columns: active.includes(col)
                        ? active.filter((c) => c !== col)
                        : [...active, col],
                    })
                  }
                />
                {col}
              </label>
            ))}
          </div>
        </Modal>
      )}
      {bulkOpen && (
        <Modal title="Alterar status em massa" close={() => setBulkOpen(false)}>
          <div className="stack">
            <p>{chosen.length} empresas selecionadas.</p>
            <Select
              label="Validação"
              value={bulkValues.validation ?? ''}
              options={validations}
              empty="Manter validação"
              onChange={(v) =>
                setBulk((prev) => ({
                  ...prev,
                  validation: v as Overlay['validation'],
                }))
              }
            />
            <Select
              label="Etapa comercial"
              value={bulkValues.stage ?? ''}
              options={stages}
              empty="Manter etapa"
              onChange={(v) =>
                setBulk((prev) => ({ ...prev, stage: v as Overlay['stage'] }))
              }
            />
            <button
              className="button primary"
              disabled={!bulkValues.validation && !bulkValues.stage}
              onClick={() => {
                bulk(
                  chosen.map((e) => e.company),
                  {
                    ...(bulkValues.validation
                      ? {
                          validation: bulkValues.validation,
                          validatedAt: new Date().toISOString(),
                        }
                      : {}),
                    ...(bulkValues.stage ? { stage: bulkValues.stage } : {}),
                  },
                )
                setBulkOpen(false)
                setSelected(new Set())
              }}
            >
              Aplicar alterações
            </button>
          </div>
        </Modal>
      )}
    </div>
  )
}
