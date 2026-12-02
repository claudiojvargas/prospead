import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowUpRight,
  CalendarDays,
  Kanban,
  List,
  PencilLine,
} from 'lucide-react'
import {
  Badge,
  CompanyLink,
  Empty,
  IconButton,
  Modal,
  SectionHeader,
  Select,
} from '../components/ui'
import { ExportButton } from '../components/export-button'
import { SalesForm } from '../components/sales-form'
import { useProspects } from '../hooks/use-prospects'
import { stages, type Stage } from '../schemas/prospect'
import {
  companyName,
  currency,
  dateLabel,
  score,
  stageOf,
  sumKnown,
  ticketOf,
} from '../services/business'
import { useWorkspace } from '../stores/workspace'
export default function Pipeline() {
  const { entries, data } = useProspects()
  const configure = useWorkspace((s) => s.configure)
  const update = useWorkspace((s) => s.update)
  const [dragging, setDragging] = useState<string>()
  const [over, setOver] = useState<Stage>()
  const [edit, setEdit] = useState<string>()
  const [feedback, setFeedback] = useState('')
  const active = entries.find((e) => e.company.id === edit)
  const grouped = useMemo(
    () =>
      Object.fromEntries(
        stages.map((stage) => [
          stage,
          entries.filter((e) => stageOf(e.overlay) === stage),
        ]),
      ),
    [entries],
  )
  const move = (id: string, stage: Stage) => {
    const entry = entries.find((e) => e.company.id === id)
    if (entry && stageOf(entry.overlay) !== stage) {
      update(entry.company, { stage })
      setFeedback(companyName(entry.company) + ' movida para ' + stage + '.')
    }
  }
  return (
    <div className="page-stack">
      <SectionHeader
        title="Pipeline"
        description="Acompanhe as oportunidades e organize os próximos passos comerciais."
      >
        <div className="segmented">
          <IconButton
            label="Visualização Kanban"
            className={data.pipelineView === 'kanban' ? 'active' : ''}
            onClick={() => configure({ pipelineView: 'kanban' })}
          >
            <Kanban size={17} />
          </IconButton>
          <IconButton
            label="Visualização em tabela"
            className={data.pipelineView === 'table' ? 'active' : ''}
            onClick={() => configure({ pipelineView: 'table' })}
          >
            <List size={17} />
          </IconButton>
        </div>
        <ExportButton entries={entries} name="prospecthub-pipeline" />
      </SectionHeader>
      <div className="sr-only" role="status">
        {feedback}
      </div>
      {!entries.length ? (
        <div className="panel">
          <Empty
            title="Pipeline vazio"
            action={
              <Link className="button" to="/fontes">
                Ver fontes
              </Link>
            }
          />
        </div>
      ) : data.pipelineView === 'kanban' ? (
        <div
          className="kanban"
          tabIndex={0}
          aria-label="Pipeline, rolagem horizontal"
        >
          {stages.map((stage) => (
            <section
              className={
                'kanban-column ' + (over === stage ? 'drop-active' : '')
              }
              key={stage}
              onDragOver={(e) => {
                if (dragging) {
                  e.preventDefault()
                  e.dataTransfer.dropEffect = 'move'
                  setOver(stage)
                }
              }}
              onDragLeave={(e) => {
                if (!e.currentTarget.contains(e.relatedTarget as Node))
                  setOver(undefined)
              }}
              onDrop={(e) => {
                e.preventDefault()
                if (dragging) move(dragging, stage)
                setDragging(undefined)
                setOver(undefined)
              }}
            >
              <div className="kanban-heading">
                <Badge>{stage}</Badge>
                <span>{grouped[stage].length}</span>
              </div>
              <div className="kanban-amount">
                {currency(
                  sumKnown(
                    grouped[stage].map((e) => ticketOf(e.company, e.overlay)),
                  ),
                )}
              </div>
              {grouped[stage].length ? (
                grouped[stage].map(({ company, overlay }) => (
                  <article
                    draggable
                    className={
                      'panel kanban-card ' +
                      (dragging === company.id ? 'dragging' : '')
                    }
                    key={company.id}
                    onDragStart={(e) => {
                      e.dataTransfer.effectAllowed = 'move'
                      e.dataTransfer.setData('text/plain', company.id)
                      setDragging(company.id)
                    }}
                    onDragEnd={() => {
                      setDragging(undefined)
                      setOver(undefined)
                    }}
                  >
                    <CompanyLink company={company} subtitle={company.city} />
                    <div className="inline-between">
                      <Badge>
                        {score(company, overlay, data.weights).priority}
                      </Badge>
                      <strong>{currency(ticketOf(company, overlay))}</strong>
                    </div>
                    <div className="inline-between">
                      <span className="muted">
                        {overlay.followUp && (
                          <>
                            <CalendarDays size={13} />{' '}
                            {dateLabel(overlay.followUp)}
                          </>
                        )}
                      </span>
                      <IconButton
                        label={'Editar ' + companyName(company)}
                        onClick={() => setEdit(company.id)}
                      >
                        <PencilLine size={15} />
                      </IconButton>
                    </div>
                  </article>
                ))
              ) : (
                <div className="kanban-empty">Nenhuma empresa</div>
              )}
            </section>
          ))}
        </div>
      ) : (
        <section className="panel table-scroll">
          <table>
            <thead>
              <tr>
                <th>Empresa</th>
                <th>Etapa comercial</th>
                <th>Valor estimado</th>
                <th>Proposta</th>
                <th>Valor fechado</th>
                <th>Próximo follow-up</th>
                <th>Ações</th>
              </tr>
            </thead>
            <tbody>
              {entries.map(({ company, overlay }) => (
                <tr key={company.id}>
                  <td>
                    <CompanyLink company={company} subtitle={company.city} />
                  </td>
                  <td>
                    <Select
                      label={'Etapa de ' + companyName(company)}
                      value={stageOf(overlay)}
                      options={stages}
                      onChange={(v) => move(company.id, v as Stage)}
                    />
                  </td>
                  <td>{currency(ticketOf(company, overlay))}</td>
                  <td>{currency(overlay.proposal)}</td>
                  <td>{currency(overlay.closed)}</td>
                  <td>{dateLabel(overlay.followUp)}</td>
                  <td>
                    <div className="actions">
                      <IconButton
                        label="Editar dados comerciais"
                        onClick={() => setEdit(company.id)}
                      >
                        <PencilLine size={15} />
                      </IconButton>
                      <Link
                        className="icon-button"
                        aria-label="Abrir detalhes"
                        to={'/empresas/' + encodeURIComponent(company.id)}
                      >
                        <ArrowUpRight size={15} />
                      </Link>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}
      {active && (
        <Modal
          title={'Dados comerciais · ' + companyName(active.company)}
          close={() => setEdit(undefined)}
        >
          <SalesForm
            {...active}
            onSave={() => {
              setEdit(undefined)
              setFeedback('Dados comerciais salvos.')
            }}
          />
        </Modal>
      )}
    </div>
  )
}
