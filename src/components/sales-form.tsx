import { useState } from 'react'
import { Save } from 'lucide-react'
import {
  overlaySchema,
  stages,
  type Company,
  type Overlay,
} from '../schemas/prospect'
import { dateISO, stageOf, ticketOf } from '../services/business'
import { useWorkspace } from '../stores/workspace'

const fields = [
  ['estimated', 'Valor estimado', 'number'],
  ['proposal', 'Valor da proposta', 'number'],
  ['closed', 'Valor fechado', 'number'],
  ['received', 'Valor recebido', 'number'],
  ['firstContact', 'Primeiro contato', 'date'],
  ['lastContact', 'Último contato', 'date'],
  ['followUp', 'Próximo follow-up', 'date'],
  ['channel', 'Canal de contato', 'text'],
  ['owner', 'Responsável', 'text'],
  ['lostReason', 'Motivo de perda', 'text'],
] as const
export function SalesForm({
  company,
  overlay,
  onSave,
}: {
  company: Company
  overlay: Overlay
  onSave?: () => void
}) {
  const [values, setValues] = useState<Record<string, string>>(() =>
    Object.fromEntries(
      fields.map(([key]) => [
        key,
        String(
          (key === 'estimated' ? ticketOf(company, overlay) : overlay[key]) ??
            '',
        ),
      ]),
    ),
  )
  const [stage, setStage] = useState(stageOf(overlay))
  const [notes, setNotes] = useState(overlay.salesNotes ?? '')
  const [feedback, setFeedback] = useState('')
  const update = useWorkspace((s) => s.update)
  function submit() {
    const next = {
      stage,
      salesNotes: notes.trim() || undefined,
      ...Object.fromEntries(
        fields.map(([key, , type]) => [
          key,
          values[key] === ''
            ? undefined
            : type === 'number'
              ? Number(values[key])
              : values[key],
        ]),
      ),
    }
    const result = overlaySchema.safeParse(next)
    if (!result.success) {
      setFeedback('Confira os valores, datas e campos do formulário.')
      return
    }
    update(company, result.data, 'Dados comerciais atualizados')
    setFeedback('Dados comerciais salvos.')
    onSave?.()
  }
  return (
    <form
      className="stack"
      onSubmit={(e) => {
        e.preventDefault()
        submit()
      }}
    >
      <div className="form-grid">
        <label className="form-field">
          <span>Etapa comercial</span>
          <select
            value={stage}
            onChange={(e) => setStage(e.target.value as typeof stage)}
          >
            {stages.map((v) => (
              <option key={v}>{v}</option>
            ))}
          </select>
        </label>
        {fields.map(([key, label, type]) => (
          <label key={key} className="form-field">
            <span>{label}</span>
            <input
              type={type}
              min={type === 'number' ? 0 : undefined}
              step={type === 'number' ? '0.01' : undefined}
              value={values[key]}
              onChange={(e) => setValues({ ...values, [key]: e.target.value })}
            />
          </label>
        ))}
      </div>
      <label className="form-field">
        <span>Anotações comerciais</span>
        <textarea
          rows={3}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
        />
      </label>
      <div className="actions wrap">
        <button className="button primary">
          <Save size={16} /> Salvar informações
        </button>
        <button
          type="button"
          className="button"
          onClick={() => {
            const today = dateISO()
            update(
              company,
              {
                firstContact: overlay.firstContact ?? today,
                lastContact: today,
              },
              'Contato registrado',
            )
            setValues((v) => ({
              ...v,
              firstContact: v.firstContact || today,
              lastContact: today,
            }))
            setFeedback('Contato registrado.')
          }}
        >
          Registrar contato hoje
        </button>
        <span role="status">{feedback}</span>
      </div>
    </form>
  )
}
