import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ChevronLeft, ChevronRight, Keyboard } from 'lucide-react'
import {
  Badge,
  CompanyLink,
  Empty,
  PanelHeader,
  SectionHeader,
  Select,
} from '../components/ui'
import { ValidationForm } from '../components/validation-form'
import { useProspects } from '../hooks/use-prospects'
import { validations, type Validation } from '../schemas/prospect'
import { dateLabel, validationOf } from '../services/business'
import { useWorkspace } from '../stores/workspace'

export default function ValidationPage() {
  const { entries } = useProspects()
  const [filter, setFilter] = useState('')
  const [index, setIndex] = useState(0)
  const update = useWorkspace((s) => s.update)
  const rows = filter
    ? entries.filter((e) => validationOf(e.overlay) === filter)
    : entries
  const pos = Math.max(0, Math.min(index, rows.length - 1))
  const entry = rows[pos]
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (
        !entry ||
        e.metaKey ||
        e.ctrlKey ||
        e.altKey ||
        e.repeat ||
        (e.target instanceof HTMLElement &&
          e.target.closest(
            'input, textarea, select, [contenteditable], dialog',
          ))
      )
        return
      const statuses: Record<string, Validation> = {
        v: 'Validada',
        d: 'Descartada',
        r: 'Em revisão',
      }
      if (e.key === 'ArrowLeft') {
        e.preventDefault()
        setIndex(Math.max(0, pos - 1))
      }
      if (e.key === 'ArrowRight') {
        e.preventDefault()
        setIndex(Math.min(rows.length - 1, pos + 1))
      }
      const validation = statuses[e.key.toLowerCase()]
      if (validation) {
        e.preventDefault()
        update(entry.company, {
          validation,
          validatedAt: new Date().toISOString(),
        })
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [entry, pos, rows.length, update])
  return (
    <div className="page-stack">
      <SectionHeader
        title="Validação"
        description="Verifique as informações da pesquisa e registre as evidências de cada oportunidade."
      >
        <Select
          label="Filtrar validação"
          value={filter}
          options={validations}
          empty="Todos os status"
          onChange={(v) => {
            setFilter(v)
            setIndex(0)
          }}
        />
      </SectionHeader>
      {!entry ? (
        <div className="panel">
          <Empty
            title="Nenhuma empresa para validar"
            action={
              <Link to="/empresas" className="button">
                Ver empresas
              </Link>
            }
          />
        </div>
      ) : (
        <section className="panel validation-panel">
          <PanelHeader
            title="Fila de validação"
            description={`${pos + 1} de ${rows.length} empresas`}
          >
            <div className="actions">
              <button
                className="button"
                disabled={pos === 0}
                onClick={() => setIndex(pos - 1)}
              >
                <ChevronLeft size={15} /> Anterior
              </button>
              <button
                className="button"
                disabled={pos === rows.length - 1}
                onClick={() => setIndex(pos + 1)}
              >
                Próxima <ChevronRight size={15} />
              </button>
            </div>
          </PanelHeader>
          <div className="validation-company">
            <CompanyLink
              company={entry.company}
              subtitle={[entry.company.city, entry.company.segment]
                .filter(Boolean)
                .join(' · ')}
            />
            <div className="actions">
              <Badge>{validationOf(entry.overlay)}</Badge>
              <small className="muted">
                Última validação {dateLabel(entry.overlay.validatedAt)}
              </small>
            </div>
          </div>
          <div className="panel-body">
            <ValidationForm
              key={entry.company.id}
              {...entry}
              advance={() => setIndex(Math.min(pos + 1, rows.length - 1))}
            />
          </div>
        </section>
      )}
      <div className="shortcut-note">
        <Keyboard size={16} /> <kbd>←</kbd> <kbd>→</kbd> Navegar <kbd>V</kbd>{' '}
        Validar <kbd>D</kbd> Descartar <kbd>R</kbd> Revisar
      </div>
    </div>
  )
}
