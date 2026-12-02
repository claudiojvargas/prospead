import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowDownToLine,
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  Building2,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  CircleDollarSign,
  Crosshair,
  Layers3,
  Radar,
  Target,
  TrendingUp,
  Zap,
} from 'lucide-react'
import { Badge, CompanyLink, Empty, PanelHeader } from '../components/ui'
import { ExportButton } from '../components/export-button'
import {
  Distribution,
  Timeline,
  type Point,
} from '../components/dashboard-charts'
import { useProspects, type Entry } from '../hooks/use-prospects'
import { category } from '../config/catalog'
import {
  addDays,
  compactMoney,
  currency,
  dateISO,
  financialGoal,
  score,
  situationOf,
  stageOf,
  sumKnown,
  ticketOf,
  validationOf,
} from '../services/business'
import { stages } from '../schemas/prospect'

function counts(values: string[]): Point[] {
  const tally = new Map<string, number>()
  for (const value of values) tally.set(value, (tally.get(value) ?? 0) + 1)
  return [...tally]
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value)
}
function RadarArt() {
  return (
    <div className="radar-art" aria-hidden="true">
      <div className="radar-orbit orbit-outer" />
      <div className="radar-orbit orbit-mid" />
      <div className="radar-orbit orbit-inner" />
      <div className="radar-cross cross-x" />
      <div className="radar-cross cross-y" />
      <div className="radar-center">
        <Crosshair size={46} strokeWidth={1.15} />
      </div>
      <span className="radar-node node-one" />
      <span className="radar-node node-two" />
      <span className="radar-node node-three" />
      <span className="radar-node node-four" />
      <span className="radar-plus plus-one">+</span>
      <span className="radar-plus plus-two">+</span>
      <span className="radar-plus plus-three">+</span>
    </div>
  )
}
export default function Dashboard() {
  const { entries, data, isDemo } = useProspects()
  const [range, setRange] = useState('14')
  const [expanded, setExpanded] = useState(false)
  const end = isDemo
    ? entries.reduce(
        (v, e) =>
          (e.company.researchDate ?? '') > v ? e.company.researchDate! : v,
        '',
      ) || dateISO()
    : dateISO()
  const start = dateISO(addDays(new Date(end + 'T12:00:00'), 1 - Number(range)))
  const visible = useMemo(
    () =>
      entries.filter(
        ({ company }) =>
          range === '0' ||
          !company.researchDate ||
          (company.researchDate >= start && company.researchDate <= end),
      ),
    [entries, range, start, end],
  )
  const metrics = useMemo(() => {
    const rows = visible.map((e) => ({
      ...e,
      priority: score(e.company, e.overlay, data.weights).priority,
    }))
    const overlays = rows.map((e) => ({
      ...e.overlay,
      estimated: ticketOf(e.company, e.overlay),
    }))
    const byStage = (stage: string) =>
      rows.filter((e) => stageOf(e.overlay) === stage).length
    const byValidation = (status: string) =>
      rows.filter((e) => validationOf(e.overlay) === status).length
    const bySituation = (status: string) =>
      rows.filter((e) => situationOf(e.company, e.overlay) === status).length
    const amountByCity = new Map<string, number>()
    for (const e of rows) {
      const amount = ticketOf(e.company, e.overlay)
      if (amount != null) {
        const city = e.company.city ?? 'Não informada'
        amountByCity.set(city, (amountByCity.get(city) ?? 0) + amount)
      }
    }
    const dated = visible.flatMap((e) => e.company.researchDate ?? []).sort()
    const dateStart = range === '0' ? dated[0] : start
    const dateEnd = range === '0' ? dated.at(-1) : end
    const timeline: Point[] = []
    if (dated.length && dateStart && dateEnd) {
      let index = 0
      const startDay = new Date(dateStart + 'T12:00:00')
      const length = Math.round(
        (Date.parse(dateEnd) - Date.parse(dateStart)) / 86400000,
      )
      const step = Math.max(1, Math.ceil(length / 12))
      for (
        let i = 0;
        i <= length;
        i = Math.min(i + step, length + Number(i === length))
      ) {
        const d = addDays(startDay, i)
        while (index < dated.length && dated[index] <= dateISO(d)) index++
        timeline.push({
          name: d
            .toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' })
            .replace('.', ''),
          value: index,
        })
      }
    }
    return {
      rows,
      overlays,
      timeline,
      amountByCity,
      byStage,
      byValidation,
      bySituation,
      high: rows.filter(
        (e) => e.priority === 'Alta' || e.priority === 'Crítica',
      ).length,
      potential: sumKnown(rows.map((e) => ticketOf(e.company, e.overlay))),
      contacts: rows.filter(
        (e) =>
          e.overlay.firstContact ||
          [
            'Contato realizado',
            'Aguardando resposta',
            'Em negociação',
            'Proposta enviada',
            'Fechado',
          ].includes(stageOf(e.overlay)),
      ).length,
    }
  }, [visible, data.weights, range, start, end])
  const goal = financialGoal(
    data.goal,
    entries.map((e) => ({
      ...e.overlay,
      estimated: ticketOf(e.company, e.overlay),
    })),
  )
  const cards = [
    {
      label: 'Empresas mapeadas',
      icon: Building2,
      tone: 'purple',
      value: metrics.rows.length,
      detail:
        counts(metrics.rows.flatMap((e) => e.company.city ?? [])).length +
        ' cidades mapeadas',
      to: '/empresas',
    },
    {
      label: 'Empresas validadas',
      icon: CheckCircle2,
      tone: 'green',
      value: metrics.byValidation('Validada'),
      detail: metrics.byValidation('Pendente') + ' aguardando validação',
      to: '/empresas?validacao=Validada',
    },
    {
      label: 'Alta prioridade',
      icon: Zap,
      tone: 'amber',
      value: metrics.high,
      detail: 'Prioridade alta ou crítica',
      to: '/empresas?prioridade=alta-critica',
    },
    {
      label: 'Potencial comercial',
      icon: CircleDollarSign,
      tone: 'blue',
      value: compactMoney(metrics.potential),
      detail: 'Em tickets estimados',
      to: '/metas',
    },
  ]
  const other: [string, string | number][] = [
    ['Empresas ativas', metrics.bySituation('Ativa')],
    ['Empresas inativas', metrics.bySituation('Inativa')],
    ['Situação desconhecida', metrics.bySituation('Não verificada')],
    ['Pendentes', metrics.byValidation('Pendente')],
    ['Descartadas', metrics.byValidation('Descartada')],
    ['Contatadas', metrics.contacts],
    ['Em negociação', metrics.byStage('Em negociação')],
    ['Clientes fechados', metrics.byStage('Fechado')],
    [
      'Valor em propostas',
      compactMoney(sumKnown(metrics.overlays.map((o) => o.proposal))),
    ],
    [
      'Valor fechado',
      compactMoney(
        sumKnown(
          metrics.overlays
            .filter((o) => o.stage === 'Fechado')
            .map((o) => o.closed),
        ),
      ),
    ],
  ]
  const distributions: {
    title: string
    values: Point[]
    money?: boolean
    pie?: boolean
  }[] = [
    {
      title: 'Empresas por cidade',
      values: counts(visible.map((e) => e.company.city ?? 'Não informada')),
    },
    {
      title: 'Empresas por segmento',
      values: counts(visible.map((e) => e.company.segment ?? 'Não informado')),
    },
    {
      title: 'Problemas identificados',
      values: counts(
        visible.flatMap((e) => [
          ...new Set(e.company.issues.map((i) => category(i.type)[0])),
        ]),
      ),
    },
    {
      title: 'Distribuição por prioridade',
      values: counts(metrics.rows.map((e) => e.priority ?? 'Não informada')),
      pie: true,
    },
    {
      title: 'Situação empresarial',
      values: counts(visible.map((e) => situationOf(e.company, e.overlay))),
      pie: true,
    },
    {
      title: 'Funil de vendas',
      values: stages.map((name) => ({ name, value: metrics.byStage(name) })),
    },
    {
      title: 'Potencial por cidade',
      values: [...metrics.amountByCity].map(([name, value]) => ({
        name,
        value,
      })),
      money: true,
    },
  ]
  const latest = [...visible]
    .sort((a, b) =>
      (b.company.researchDate ?? '').localeCompare(
        a.company.researchDate ?? '',
      ),
    )
    .slice(0, 5)
  return (
    <div className="dashboard">
      <div className="section-header dashboard-title">
        <div>
          <div className="eyebrow">
            <span /> INTELIGÊNCIA COMERCIAL
          </div>
          <h1>Visão geral</h1>
          <p>Acompanhe suas oportunidades e a evolução da prospecção.</p>
        </div>
        <div className="actions">
          <label className="date-select">
            <CalendarDays size={15} />
            <select
              aria-label="Período da visão geral"
              value={range}
              onChange={(e) => setRange(e.target.value)}
            >
              <option value="14">Últimos 14 dias</option>
              <option value="30">Últimos 30 dias</option>
              <option value="90">Últimos 90 dias</option>
              <option value="0">Todo o período</option>
            </select>
            <ChevronDown size={13} />
          </label>
          <ExportButton entries={visible} label="Exportar" />
        </div>
      </div>
      <section className="hero">
        <div className="hero-content">
          <div className="hero-label">
            <Radar size={15} /> RADAR DE OPORTUNIDADES
          </div>
          <h2>
            Transforme pesquisa
            <br />
            em <em>novos negócios.</em>
          </h2>
          <p>
            Identifique oportunidades, valide empresas e avance com
            <br className="wide-only" /> as abordagens comerciais certas.
          </p>
          <div className="actions">
            <Link className="button hero-button" to="/empresas">
              <Layers3 size={15} /> Explorar empresas <ArrowRight size={15} />
            </Link>
            <Link className="hero-link" to="/validacao">
              Ir para validação <ArrowUpRight size={14} />
            </Link>
          </div>
        </div>
        <RadarArt />
      </section>
      <div className="kpi-grid">
        {cards.map(({ icon: Icon, ...item }) => (
          <Link className="panel kpi-card" key={item.label} to={item.to}>
            <div className="kpi-top">
              <span className={'metric-icon ' + item.tone}>
                <Icon size={17} />
              </span>
              <ArrowUpRight size={15} className="kpi-arrow" />
            </div>
            <span className="kpi-label">{item.label}</span>
            <strong>{item.value}</strong>
            <span className="kpi-detail">{item.detail}</span>
          </Link>
        ))}
      </div>
      <div className="dashboard-grid">
        <section className="panel timeline-panel">
          <PanelHeader
            title="Evolução da prospecção"
            description="Empresas identificadas ao longo do tempo"
          >
            <span className="legend">
              <i /> Empresas
            </span>
          </PanelHeader>
          <Timeline values={metrics.timeline} />
        </section>
        <section className="panel goal-panel">
          <PanelHeader
            title="Meta financeira"
            description="Progresso dos negócios fechados"
          >
            <span className="metric-icon purple">
              <Target size={18} />
            </span>
          </PanelHeader>
          <div className="goal-content">
            <div className="goal-values">
              <div>
                <span>Valor fechado</span>
                <strong>{compactMoney(goal.closed)}</strong>
              </div>
              <div className="goal-target">
                <span>Meta</span>
                <strong>{compactMoney(data.goal.amount)}</strong>
              </div>
            </div>
            <div
              className="progress"
              role="progressbar"
              aria-label="Meta financeira"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.min(100, Math.round(goal.percent))}
            >
              <i style={{ width: Math.min(100, goal.percent) + '%' }} />
            </div>
            <div className="goal-progress-label">
              <strong>{Math.round(goal.percent)}% concluído</strong>
              <span>
                <CalendarDays size={13} /> {goal.days} dias restantes
              </span>
            </div>
            <Link to="/metas" className="button goal-link">
              Ver detalhes da meta <ArrowRight size={15} />
            </Link>
          </div>
        </section>
      </div>
      <section className="panel recent-panel">
        <PanelHeader
          title="Empresas recentes"
          description="Últimos registros adicionados à prospecção"
        >
          <Link className="button" to="/empresas">
            Ver todas <ArrowRight size={14} />
          </Link>
        </PanelHeader>
        {latest.length ? (
          <Recent rows={latest} weights={data.weights} />
        ) : (
          <Empty
            title="Nenhuma empresa neste período"
            text="Confira os arquivos de pesquisa ou altere o período."
            action={
              <Link className="button" to="/fontes">
                Ver fontes de dados
              </Link>
            }
          />
        )}
      </section>
      <div className="actions dashboard-more">
        <button className="button" onClick={() => setExpanded(!expanded)}>
          <TrendingUp size={16} />
          {expanded ? 'Recolher indicadores' : 'Mais indicadores e gráficos'}
          <ArrowDownRight size={14} />
        </button>
        <Link className="button" to="/relatorios">
          <ArrowDownToLine size={15} /> Relatórios
        </Link>
      </div>
      {expanded && (
        <>
          <div className="kpi-grid secondary-kpis">
            {other.map(([label, value]) => (
              <div className="panel small-kpi" key={label}>
                <span>{label}</span>
                <strong>{value}</strong>
              </div>
            ))}
          </div>
          <div className="chart-grid">
            {distributions.map((p) => (
              <section className="panel" key={p.title}>
                <PanelHeader title={p.title} />
                <Distribution {...p} />
              </section>
            ))}
          </div>
        </>
      )}
    </div>
  )
}
function Recent({
  rows,
  weights,
}: {
  rows: Entry[]
  weights: ReturnType<typeof useProspects>['data']['weights']
}) {
  return (
    <div className="table-scroll">
      <table>
        <thead>
          <tr>
            <th>Empresa</th>
            <th>Cidade</th>
            <th>Problema identificado</th>
            <th>Prioridade</th>
            <th>Ticket estimado</th>
            <th>Etapa</th>
            <th aria-label="Detalhes" />
          </tr>
        </thead>
        <tbody>
          {rows.map(({ company, overlay }, i) => (
            <tr key={company.id}>
              <td>
                <CompanyLink
                  company={company}
                  index={i}
                  subtitle={company.segment}
                />
              </td>
              <td>{company.city ?? '—'}</td>
              <td>
                {company.issues[0]
                  ? category(company.issues[0].type)[0]
                  : 'Nenhum'}
              </td>
              <td>
                <Badge>{score(company, overlay, weights).priority}</Badge>
              </td>
              <td className="money-cell">
                {currency(ticketOf(company, overlay))}
              </td>
              <td>
                <Badge>{stageOf(overlay)}</Badge>
              </td>
              <td>
                <Link
                  className="icon-button"
                  aria-label="Abrir detalhes"
                  to={'/empresas/' + encodeURIComponent(company.id)}
                >
                  <ArrowUpRight size={15} />
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
