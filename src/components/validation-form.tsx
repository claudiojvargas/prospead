import { useState } from 'react'
import {
  Check,
  ChevronRight,
  CirclePause,
  ExternalLink,
  Link2,
  Save,
  X,
} from 'lucide-react'
import {
  checklist,
  checks,
  type Company,
  type Overlay,
  type Validation,
} from '../schemas/prospect'
import { safeUrl } from '../services/prospect-loader'
import { useWorkspace } from '../stores/workspace'
import { outreachIssues } from '../services/outreach'
import { Badge } from './ui'

export function ValidationForm({
  company,
  overlay,
  advance,
}: {
  company: Company
  overlay: Overlay
  advance?: () => void
}) {
  const [evidence, setEvidence] = useState('')
  const [message, setMessage] = useState('')
  const update = useWorkspace((s) => s.update)
  const problems = outreachIssues(company, overlay)
  const save = (validation?: Validation) => {
    update(
      company,
      {
        ...(validation ? { validation } : {}),
        validatedAt: new Date().toISOString(),
      },
      validation ? undefined : 'Checklist salvo',
    )
    setMessage(validation ? 'Validação atualizada.' : 'Checklist salvo.')
    if (!validation && advance) advance()
  }
  const addEvidence = () => {
    const value = evidence.trim()
    if (!value) return
    update(
      company,
      { evidence: [...new Set([...(overlay.evidence ?? []), value])] },
      'Evidência adicionada',
    )
    setEvidence('')
    setMessage('Evidência adicionada.')
  }
  return (
    <div className="stack">
      <div className="check-grid">
        {checklist.map((label, i) => (
          <label key={label}>
            <span>
              <small>{String(i + 1).padStart(2, '0')}</small>
              {label}
            </span>
            <select
              value={overlay.checks?.[label] ?? checks[0]}
              onChange={(e) =>
                update(company, {
                  checks: {
                    ...overlay.checks,
                    [label]: e.target.value as (typeof checks)[number],
                  },
                })
              }
            >
              {checks.map((opt) => (
                <option key={opt}>{opt}</option>
              ))}
            </select>
          </label>
        ))}
      </div>
      {problems.length > 0 && (
        <details className="inset">
          <summary>Validação por problema</summary>
          <p>
            Confirme problemas específicos da pesquisa para usá-los na abordagem
            comercial.
          </p>
          <div className="stack">
            {problems.map((item) => (
              <label className="form-field" key={item.id}>
                <span className="actions wrap">
                  {item.label}
                  {item.issue.description && ' · ' + item.issue.description}
                  <Badge tone={item.verified ? 'green' : 'neutral'}>
                    {item.verified ? 'Confirmado' : 'Sem confirmação'}
                  </Badge>
                </span>
                <select
                  value={
                    overlay.issueReviews?.[item.id]?.confirmed === undefined
                      ? 'checklist'
                      : String(overlay.issueReviews[item.id].confirmed)
                  }
                  onChange={(event) => {
                    const reviews = { ...overlay.issueReviews }
                    if (event.target.value === 'checklist')
                      delete reviews[item.id]
                    else
                      reviews[item.id] = {
                        confirmed: event.target.value === 'true',
                        at: new Date().toISOString(),
                      }
                    update(
                      company,
                      { issueReviews: reviews },
                      'Validação de problema atualizada: ' + item.label,
                    )
                  }}
                >
                  <option value="checklist">Usar resultado do checklist</option>
                  <option value="true">Confirmar problema</option>
                  <option value="false">Problema não identificado</option>
                </select>
              </label>
            ))}
          </div>
        </details>
      )}
      <label className="form-field">
        <span>Observações da validação</span>
        <textarea
          rows={3}
          placeholder="Adicione observações sobre a análise…"
          value={overlay.notes ?? ''}
          onChange={(e) => update(company, { notes: e.target.value })}
        />
      </label>
      <div className="form-field">
        <label htmlFor="evidence">Evidências</label>
        <div className="actions">
          <input
            id="evidence"
            placeholder="Cole um link ou descreva a evidência"
            value={evidence}
            onChange={(e) => setEvidence(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                addEvidence()
              }
            }}
          />
          <button
            className="button"
            disabled={!evidence.trim()}
            onClick={addEvidence}
          >
            <Link2 size={15} /> Adicionar evidência
          </button>
        </div>
        {overlay.evidence?.length ? (
          <ul className="plain-list">
            {overlay.evidence.map((v) => (
              <li key={v}>
                {safeUrl(v) ? (
                  <a href={safeUrl(v)} target="_blank" rel="noreferrer">
                    {v}
                  </a>
                ) : (
                  v
                )}
                <button
                  className="icon-button"
                  aria-label="Remover evidência"
                  onClick={() =>
                    update(
                      company,
                      {
                        evidence: overlay.evidence?.filter(
                          (item) => item !== v,
                        ),
                      },
                      'Evidência removida',
                    )
                  }
                >
                  <X size={14} />
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <small className="muted">Nenhuma evidência adicionada</small>
        )}
      </div>
      <div className="actions wrap">
        <button className="button primary" onClick={() => save('Validada')}>
          <Check size={16} /> Validar empresa
        </button>
        <button className="button" onClick={() => save('Em revisão')}>
          <CirclePause size={15} /> Marcar para revisão
        </button>
        <button className="button danger" onClick={() => save('Descartada')}>
          <X size={15} /> Descartar empresa
        </button>
        <button className="button" onClick={() => save()}>
          <Save size={15} /> {advance ? 'Salvar e avançar' : 'Salvar checklist'}
        </button>
        {advance && (
          <button className="button" onClick={advance}>
            Pular empresa <ChevronRight size={15} />
          </button>
        )}
        {company.website && (
          <a
            className="button"
            href={company.website}
            target="_blank"
            rel="noreferrer"
          >
            <ExternalLink size={15} /> Abrir site original
          </a>
        )}
      </div>
      <div className="form-feedback" role="status">
        {message}
      </div>
    </div>
  )
}
