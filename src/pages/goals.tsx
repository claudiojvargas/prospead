import { useState } from 'react'
import {
  CalendarDays,
  CircleDollarSign,
  PencilLine,
  Target,
  TrendingUp,
} from 'lucide-react'
import { Info, Modal, PanelHeader, SectionHeader } from '../components/ui'
import { useProspects } from '../hooks/use-prospects'
import { goalSchema } from '../schemas/prospect'
import {
  currency,
  dateLabel,
  financialGoal,
  ticketOf,
} from '../services/business'
import { useWorkspace } from '../stores/workspace'

export default function Goals() {
  const { entries, data } = useProspects()
  const configure = useWorkspace((s) => s.configure)
  const [edit, setEdit] = useState(false)
  const [form, setForm] = useState(data.goal)
  const [error, setError] = useState('')
  const result = financialGoal(
    data.goal,
    entries.map((e) => ({
      ...e.overlay,
      estimated: ticketOf(e.company, e.overlay),
    })),
  )
  const details = [
    ['Valor restante', currency(result.remaining)],
    ['Dias restantes', String(result.days)],
    ['Meta diária restante', currency(result.daily)],
    ['Ticket médio', currency(result.average)],
    [
      'Vendas estimadas necessárias',
      result.sales == null ? '—' : String(result.sales),
    ],
    ['Valor em negociação', currency(result.negotiation)],
    ['Valor em propostas enviadas', currency(result.proposals)],
    ['Projeção de fechamento', currency(result.projection)],
  ]
  return (
    <div className="page-stack">
      <SectionHeader
        title="Metas financeiras"
        description="Acompanhe seus negócios fechados, recebimentos e oportunidades em aberto."
      >
        <button
          className="button primary"
          onClick={() => {
            setForm(data.goal)
            setEdit(true)
            setError('')
          }}
        >
          <PencilLine size={16} /> Editar meta
        </button>
      </SectionHeader>
      <section className="panel">
        <PanelHeader
          title="Progresso da meta"
          description={
            dateLabel(data.goal.start) + ' a ' + dateLabel(data.goal.end)
          }
        >
          <span className="metric-icon purple">
            <Target size={18} />
          </span>
        </PanelHeader>
        <div className="panel-body stack">
          <div className="form-grid">
            {[
              {
                label: 'Valor fechado',
                value: result.closed,
                icon: TrendingUp,
              },
              {
                label: 'Valor recebido',
                value: result.received,
                icon: CircleDollarSign,
              },
              {
                label: 'Meta financeira',
                value: data.goal.amount,
                icon: Target,
              },
            ].map(({ label, value, icon: Icon }) => (
              <div className="inset small-kpi" key={label}>
                <span>
                  <Icon size={15} /> {label}
                </span>
                <strong>{currency(value)}</strong>
              </div>
            ))}
          </div>
          <div
            className="progress"
            role="progressbar"
            aria-label="Percentual da meta financeira"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.min(100, Math.round(result.percent))}
          >
            <i style={{ width: Math.min(100, result.percent) + '%' }} />
          </div>
          <div className="goal-progress-label">
            <strong>{Math.round(result.percent)}% concluído</strong>
            <span>
              <CalendarDays size={14} /> {result.days} dias restantes
            </span>
          </div>
        </div>
      </section>
      <div className="kpi-grid secondary-kpis">
        {details.map(([label, value]) => (
          <div className="panel small-kpi" key={label}>
            <span>{label}</span>
            <strong>{value}</strong>
          </div>
        ))}
      </div>
      <Info title="Como os valores são calculados">
        O progresso usa negócios fechados. Recebimentos são informados
        separadamente no pipeline. Valores sem data de fechamento ficam no total
        do período. A projeção é uma estimativa baseada no ritmo do período e
        exige pelo menos dois negócios com valor e três dias decorridos.
      </Info>
      {edit && (
        <Modal title="Editar meta financeira" close={() => setEdit(false)}>
          <form
            className="stack"
            onSubmit={(e) => {
              e.preventDefault()
              const parsed = goalSchema.safeParse(form)
              if (!parsed.success) {
                setError(
                  'Informe um valor positivo e confira as datas do período.',
                )
                return
              }
              configure({ goal: parsed.data })
              setEdit(false)
            }}
          >
            <label className="form-field">
              <span>Valor da meta (R$)</span>
              <input
                type="number"
                min="0.01"
                step="0.01"
                required
                value={form.amount || ''}
                onChange={(e) =>
                  setForm({ ...form, amount: Number(e.target.value) })
                }
              />
            </label>
            <div className="form-grid">
              <label className="form-field">
                <span>Data inicial</span>
                <input
                  type="date"
                  required
                  value={form.start}
                  onChange={(e) => setForm({ ...form, start: e.target.value })}
                />
              </label>
              <label className="form-field">
                <span>Data final</span>
                <input
                  type="date"
                  required
                  value={form.end}
                  onChange={(e) => setForm({ ...form, end: e.target.value })}
                />
              </label>
            </div>
            {error && (
              <div role="alert" className="error-text">
                {error}
              </div>
            )}
            <button className="button primary">Salvar meta</button>
          </form>
        </Modal>
      )}
    </div>
  )
}
