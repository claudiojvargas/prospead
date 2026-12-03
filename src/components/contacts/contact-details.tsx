import { useState } from 'react'
import { Clipboard, ExternalLink, MessageCircle } from 'lucide-react'
import { Badge, Empty, Fields, IconButton, PanelHeader, copyText } from '../ui'
import type { Company, Overlay } from '../../schemas/prospect'
import {
  companyName,
  dateLabel,
  formatKey,
  validationOf,
} from '../../services/business'
import { type OutreachIssue } from '../../services/outreach'
import { safeUrl } from '../../services/prospect-loader'
import { normalizeWhatsApp } from '../../services/whatsapp'
import { useWorkspace } from '../../stores/workspace'

export function ContactDetails({
  company,
  overlay,
  problem,
  onValidation,
  feedback,
}: {
  company: Company
  overlay: Overlay
  problem?: OutreachIssue
  onValidation: () => void
  feedback: (text: string) => void
}) {
  const update = useWorkspace((state) => state.updateOutreach)
  const [input, setInput] = useState('')
  const whatsapp = overlay.outreach?.whatsapp ?? company.whatsapp
  const number = normalizeWhatsApp(whatsapp)
  const ordinaryPhone = normalizeWhatsApp(company.phone)
  const save = (value: string) => {
    update(company, { type: 'whatsapp', number: '+' + value })
    setInput('')
    feedback('WhatsApp confirmado para esta empresa.')
  }
  const fields = [
    ['Empresa', companyName(company)],
    ['Responsável', company.contactPerson],
    ['WhatsApp', whatsapp],
    ['Telefone', company.phone],
    ['E-mail', company.email],
    ['Site', company.website],
  ] as const
  const evidence = problem
    ? [
        ...new Set(
          [problem.issue.evidence, ...(overlay.evidence ?? [])].filter(
            (value): value is string => !!value,
          ),
        ),
      ]
    : []

  return (
    <div className="stack">
      <section className="panel">
        <PanelHeader title="Informações de contato">
          <Badge>{validationOf(overlay)}</Badge>
        </PanelHeader>
        <div className="panel-body stack">
          <dl className="contact-fields">
            {fields.map(([label, value]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>
                  {label === 'Site' && value ? (
                    <a
                      className="inline-link"
                      href={value}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {value}
                      <ExternalLink size={13} />
                    </a>
                  ) : (
                    <span>{value ?? '—'}</span>
                  )}
                  {value && (
                    <IconButton
                      label={'Copiar ' + label}
                      onClick={() => {
                        void copyText(value)
                          .then(() => feedback(label + ' copiado.'))
                          .catch(() => feedback('Não foi possível copiar.'))
                      }}
                    >
                      <Clipboard size={14} />
                    </IconButton>
                  )}
                </dd>
              </div>
            ))}
          </dl>
          <div className="actions wrap">
            <Badge tone={number ? 'green' : whatsapp ? 'red' : 'neutral'}>
              {number
                ? 'WhatsApp válido'
                : whatsapp
                  ? 'Número inválido'
                  : 'Sem WhatsApp'}
            </Badge>
            <button
              type="button"
              className="text-button"
              onClick={onValidation}
            >
              Abrir validação
            </button>
          </div>
          {!number && ordinaryPhone && (
            <button
              type="button"
              className="button"
              onClick={() => save(ordinaryPhone)}
            >
              <MessageCircle size={15} /> Confirmar telefone como WhatsApp
            </button>
          )}
          <form
            className="stack"
            onSubmit={(event) => {
              event.preventDefault()
              const normalized = normalizeWhatsApp(input)
              if (normalized) save(normalized)
            }}
          >
            <label className="form-field">
              <span>{number ? 'Atualizar WhatsApp' : 'Informar WhatsApp'}</span>
              <input
                type="tel"
                placeholder="+55 (51) 99999-9999"
                value={input}
                onChange={(event) => setInput(event.target.value)}
              />
            </label>
            {input.trim() && !normalizeWhatsApp(input) && (
              <small className="error-text">
                Confira o número e informe o DDD ou o código do país.
              </small>
            )}
            <div className="actions wrap">
              <button className="button" disabled={!normalizeWhatsApp(input)}>
                Salvar número
              </button>
              {overlay.outreach?.whatsapp && (
                <button
                  type="button"
                  className="text-button"
                  onClick={() => {
                    update(company, { type: 'whatsapp' })
                    feedback(
                      'Número informado removido. O contato da pesquisa foi restaurado.',
                    )
                  }}
                >
                  Usar número da pesquisa
                </button>
              )}
            </div>
          </form>
        </div>
      </section>
      <section className="panel">
        <PanelHeader title="Problema usado na abordagem" />
        <div className="panel-body stack">
          {problem ? (
            <>
              <div className="inline-between contact-summary-heading">
                <h3>{problem.label}</h3>
                <Badge tone={problem.verified ? 'green' : 'amber'}>
                  {problem.verified ? 'Validado' : 'Não validado'}
                </Badge>
              </div>
              <p className="muted contact-description">
                {problem.issue.description ?? 'Sem descrição.'}
              </p>
              <Fields
                values={[
                  [
                    'Gravidade',
                    problem.issue.severity
                      ? formatKey(problem.issue.severity)
                      : undefined,
                  ],
                  [
                    'Verificação',
                    dateLabel(problem.verifiedAt) !== '—'
                      ? dateLabel(problem.verifiedAt)
                      : problem.issue.date,
                  ],
                  ['Oportunidade relacionada', problem.opportunity?.service],
                ]}
              />
              <div>
                <h3>Evidências</h3>
                {evidence.length > 0 ? (
                  <ul className="plain-list">
                    {evidence.map((value) => {
                      const url = safeUrl(value)
                      return (
                        <li key={value}>
                          {url ? (
                            <a
                              href={url}
                              target="_blank"
                              rel="noopener noreferrer"
                            >
                              {value} <ExternalLink size={12} />
                            </a>
                          ) : (
                            value
                          )}
                        </li>
                      )
                    })}
                  </ul>
                ) : (
                  <small className="muted">Nenhuma evidência disponível.</small>
                )}
              </div>
            </>
          ) : (
            <Empty
              title="Nenhum problema selecionado"
              text="Use uma abordagem consultiva ou escolha um problema da pesquisa."
            />
          )}
        </div>
      </section>
    </div>
  )
}
