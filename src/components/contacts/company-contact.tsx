import { useRef, useState } from 'react'
import {
  Clipboard,
  MessageCircle,
  RefreshCw,
  RotateCcw,
  Save,
} from 'lucide-react'
import { Badge, Info, Modal, PanelHeader, copyText } from '../ui'
import { ContactDetails } from './contact-details'
import { ContactHistory } from './contact-history'
import {
  outreachTemplates,
  outreachVariables,
  templateCategories,
} from '../../config/outreach-templates'
import type { OutreachDraft, OutreachInteraction } from '../../schemas/outreach'
import type { Company, Overlay } from '../../schemas/prospect'
import {
  compatibleTemplate,
  createDraft,
  generateMessage,
  outreachIssues,
  outreachValues,
  recommendTemplate,
  resolveVariables,
  templateById,
} from '../../services/outreach'
import { normalizeWhatsApp, whatsAppLink } from '../../services/whatsapp'
import { useWorkspace } from '../../stores/workspace'

export function CompanyContact({
  company,
  overlay,
  onValidation,
}: {
  company: Company
  overlay: Overlay
  onValidation: () => void
}) {
  const update = useWorkspace((state) => state.updateOutreach)
  const configure = useWorkspace((state) => state.configure)
  const sender = useWorkspace((state) => state.data.senderName)
  const [notice, setNotice] = useState('')
  const [replacement, setReplacement] = useState<OutreachDraft>()
  const [confirming, setConfirming] = useState<OutreachInteraction>()
  const [followUp, setFollowUp] = useState('')
  const editor = useRef<HTMLTextAreaElement>(null)
  // An initial draft keeps its identity across opening and copying before the first save.
  const initialId = useRef<string | undefined>(undefined)
  const draft = overlay.outreach?.draft
  const problems = outreachIssues(company, overlay)
  const problem = draft
    ? problems.find((item) => item.id === draft.problemId)
    : problems[0]
  const recommendation = recommendTemplate(problem)
  const template = (draft && templateById(draft.templateId)) || recommendation
  const selection = draft?.selection ?? 'automatic'
  const text =
    draft?.text ?? generateMessage(template, company, problem, sender)
  const resolved = resolveVariables(
    text,
    outreachValues(company, problem, sender),
  )
  const whatsapp = overlay.outreach?.whatsapp ?? company.whatsapp
  const number = normalizeWhatsApp(whatsapp)
  const href = resolved.unresolved.length
    ? undefined
    : whatsAppLink(whatsapp, resolved.text)
  const interactions = [...(overlay.outreach?.interactions ?? [])].sort(
    (a, b) => b.openedAt.localeCompare(a.openedAt),
  )
  const awaiting = interactions.find((item) => !item.confirmedAt)
  const currentDraft = (): OutreachDraft => {
    if (draft) return draft
    initialId.current ??= crypto.randomUUID()
    return {
      ...createDraft(template, company, problem, sender, selection),
      id: initialId.current,
      text,
    }
  }

  function saveDraft(next: OutreachDraft) {
    update(company, { type: 'draft', draft: next })
    setNotice('')
  }

  function replaceDraft(next: OutreachDraft) {
    if (draft?.edited && draft.text !== next.text) setReplacement(next)
    else saveDraft(next)
  }

  function chooseProblem(id: string) {
    const chosen = problems.find((item) => item.id === id)
    replaceDraft(
      createDraft(
        selection === 'manual' ? template : recommendTemplate(chosen),
        company,
        chosen,
        sender,
        selection,
      ),
    )
  }

  function chooseTemplate(id: string) {
    const chosen = templateById(id)
    replaceDraft(
      createDraft(
        chosen ?? recommendation,
        company,
        problem,
        sender,
        chosen ? 'manual' : 'automatic',
      ),
    )
  }

  function edit(value: string) {
    saveDraft({
      ...currentDraft(),
      id: crypto.randomUUID(),
      text: value,
      edited: true,
      updatedAt: new Date().toISOString(),
      savedAt: undefined,
      copiedAt: undefined,
    })
  }

  function copy(message: string, current?: OutreachDraft) {
    void copyText(message)
      .then(() => {
        if (current)
          update(company, {
            type: 'draft-status',
            draft: current,
            status: 'copiedAt',
          })
        setNotice('Mensagem copiada.')
      })
      .catch(() => setNotice('Não foi possível copiar a mensagem.'))
  }

  function openConversation() {
    if (!href || !number) return
    update(company, {
      type: 'open',
      draft: currentDraft(),
      number: '+' + number,
      message: resolved.text,
      templateName: template.name,
      problem: problem?.label,
    })
    setNotice(
      'WhatsApp aberto. Confirme o contato depois de enviar a mensagem.',
    )
  }

  function openConfirmation(item: OutreachInteraction) {
    setFollowUp(overlay.followUp ?? '')
    setConfirming(item)
  }

  function reuse(item: OutreachInteraction) {
    replaceDraft({
      id: crypto.randomUUID(),
      templateId: item.templateId,
      problemId: item.problemId,
      selection: 'manual',
      text: item.message,
      edited: true,
      updatedAt: new Date().toISOString(),
    })
    editor.current?.focus()
  }

  return (
    <div className="page-stack">
      <div className="contact-grid">
        <section className="panel contact-editor">
          <PanelHeader
            title="Preparar abordagem"
            description="Escolha o problema de referência e personalize a mensagem."
          />
          <div className="panel-body stack">
            {problems.length > 0 && (
              <label className="form-field">
                <span>Problema de referência</span>
                <select
                  value={problem?.id ?? ''}
                  onChange={(event) => chooseProblem(event.target.value)}
                >
                  <option value="">Sem problema específico</option>
                  {problems.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.label}
                      {item.issue.description
                        ? ' · ' + item.issue.description.slice(0, 64)
                        : ''}
                      {item.verified ? ' (validado)' : ''}
                    </option>
                  ))}
                </select>
              </label>
            )}
            {!problem?.verified && (
              <Info
                title={
                  problems.some((item) => item.verified)
                    ? 'Problema selecionado sem validação'
                    : 'Nenhum problema validado'
                }
              >
                O texto automático segue uma abordagem consultiva. Confirme o
                problema na aba Validação para incluir uma observação técnica.
              </Info>
            )}
            <label className="form-field">
              <span>Modelo de abordagem</span>
              <select
                value={selection === 'automatic' ? '' : template.id}
                onChange={(event) => chooseTemplate(event.target.value)}
              >
                <option value="">Automático · {recommendation.name}</option>
                {templateCategories.map((group) => (
                  <optgroup key={group} label={group}>
                    {outreachTemplates
                      .filter(
                        (item) => item.available && item.category === group,
                      )
                      .map((item) => (
                        <option key={item.id} value={item.id}>
                          {item.name}
                        </option>
                      ))}
                  </optgroup>
                ))}
              </select>
            </label>
            <div className="actions wrap">
              <Badge tone={selection === 'automatic' ? 'purple' : 'neutral'}>
                {selection === 'automatic'
                  ? 'Modelo recomendado'
                  : 'Modelo manual'}
              </Badge>
              {selection === 'automatic' &&
                template.id !== recommendation.id && (
                  <small className="muted">
                    O modelo do rascunho foi preservado. A recomendação atual é{' '}
                    {recommendation.name}.
                  </small>
                )}
            </div>
            {!compatibleTemplate(template, problem) && (
              <Info title="Modelo sem problema compatível confirmado">
                Ao gerar pelo modelo, o texto consultivo será usado até que um
                problema compatível seja validado.
              </Info>
            )}
            {template.category === 'Follow-up' && !overlay.firstContact && (
              <Info title="Nenhum contato anterior registrado">
                Confirme que já houve contato antes de usar este modelo.
              </Info>
            )}
            <label className="form-field">
              <span>Mensagem comercial</span>
              <textarea
                ref={editor}
                rows={12}
                value={text}
                onChange={(event) => edit(event.target.value)}
                placeholder="Escreva sua mensagem…"
              />
            </label>
            <div className="inline-between contact-editor-status">
              <div className="actions wrap">
                {draft?.edited && <Badge tone="blue">Mensagem editada</Badge>}
                <Badge tone={draft?.savedAt ? 'green' : 'neutral'}>
                  {draft?.savedAt
                    ? 'Rascunho salvo'
                    : draft
                      ? 'Rascunho local'
                      : 'Mensagem preparada'}
                </Badge>
                {draft?.copiedAt && (
                  <Badge tone="neutral">Mensagem copiada</Badge>
                )}
              </div>
              <small className="muted">
                {Array.from(resolved.text).length.toLocaleString('pt-BR')}{' '}
                caracteres
              </small>
            </div>
            <details className="inset">
              <summary>Variáveis da mensagem</summary>
              <p className="muted contact-description">
                {outreachVariables
                  .map((field) => '{{' + field + '}}')
                  .join(', ')}
              </p>
              <label className="form-field">
                <span>Nome do remetente</span>
                <input
                  value={sender ?? ''}
                  onChange={(event) =>
                    configure({ senderName: event.target.value })
                  }
                />
              </label>
            </details>
            {resolved.unresolved.length > 0 && (
              <Info title="Variáveis pendentes">
                Preencha ou remova{' '}
                {resolved.unresolved
                  .map((field) => '{{' + field + '}}')
                  .join(', ')}{' '}
                para usar a mensagem.
              </Info>
            )}
            {resolved.unresolved.length === 0 && resolved.text !== text && (
              <details className="inset">
                <summary>Prévia com variáveis preenchidas</summary>
                <p className="contact-message">{resolved.text}</p>
              </details>
            )}
            <div className="actions wrap">
              <button
                className="button"
                onClick={() =>
                  replaceDraft(
                    createDraft(template, company, problem, sender, selection),
                  )
                }
              >
                <RotateCcw size={15} /> Restaurar padrão
              </button>
              <button
                className="button"
                onClick={() =>
                  replaceDraft(
                    createDraft(
                      selection === 'automatic' ? recommendation : template,
                      company,
                      problem,
                      sender,
                      selection,
                    ),
                  )
                }
              >
                <RefreshCw size={15} /> Gerar novamente
              </button>
            </div>
            <div className="contact-primary-actions stack">
              <div className="actions wrap">
                {href ? (
                  <a
                    className="button primary"
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={openConversation}
                    onAuxClick={(event) => {
                      if (event.button === 1) openConversation()
                    }}
                  >
                    <MessageCircle size={17} /> Abrir WhatsApp
                  </a>
                ) : (
                  <button className="button primary" disabled>
                    <MessageCircle size={17} /> Abrir WhatsApp
                  </button>
                )}
                <button
                  className="button"
                  disabled={
                    !resolved.text.trim() || !!resolved.unresolved.length
                  }
                  onClick={() => copy(resolved.text, currentDraft())}
                >
                  <Clipboard size={15} /> Copiar mensagem
                </button>
                <button
                  className="button"
                  disabled={!text.trim()}
                  onClick={() => {
                    update(company, {
                      type: 'draft-status',
                      draft: currentDraft(),
                      status: 'savedAt',
                    })
                    setNotice('Rascunho salvo.')
                  }}
                >
                  <Save size={15} /> Salvar rascunho
                </button>
              </div>
              {!href && (
                <small className="muted">
                  {!number
                    ? whatsapp
                      ? 'Corrija o número de WhatsApp para abrir a conversa.'
                      : 'Informe ou confirme o número de WhatsApp para abrir a conversa.'
                    : resolved.unresolved.length
                      ? 'Resolva as variáveis para abrir a conversa.'
                      : 'Escreva uma mensagem válida para abrir a conversa.'}
                </small>
              )}
              {awaiting && (
                <div className="actions wrap">
                  <Badge>WhatsApp aberto</Badge>
                  <button
                    className="button"
                    onClick={() => openConfirmation(awaiting)}
                  >
                    Confirmar contato realizado
                  </button>
                </div>
              )}
              {notice && (
                <div className="form-feedback" role="status">
                  {notice}
                </div>
              )}
            </div>
          </div>
        </section>
        <ContactDetails
          company={company}
          overlay={overlay}
          problem={problem}
          onValidation={onValidation}
          feedback={setNotice}
        />
      </div>
      <ContactHistory
        history={interactions}
        onCopy={copy}
        onReuse={reuse}
        onConfirm={openConfirmation}
        onResponse={(id) => {
          update(company, { type: 'response', id })
          setNotice('Resposta registrada.')
        }}
        onNotes={(id, notes) => {
          update(company, { type: 'notes', id, notes })
          setNotice('Observações salvas.')
        }}
      />
      {replacement && (
        <Modal
          title="Substituir a mensagem editada?"
          close={() => setReplacement(undefined)}
        >
          <div className="stack">
            <p>Esta ação vai substituir o texto do rascunho atual.</p>
            <div className="actions wrap">
              <button
                className="button"
                onClick={() => setReplacement(undefined)}
              >
                Manter rascunho
              </button>
              <button
                className="button primary"
                onClick={() => {
                  saveDraft(replacement)
                  setReplacement(undefined)
                }}
              >
                Substituir mensagem
              </button>
            </div>
          </div>
        </Modal>
      )}
      {confirming && (
        <Modal
          title="Confirmar contato realizado"
          close={() => setConfirming(undefined)}
        >
          <form
            className="stack"
            onSubmit={(event) => {
              event.preventDefault()
              update(company, {
                type: 'confirm',
                id: confirming.id,
                followUp: followUp || undefined,
              })
              setConfirming(undefined)
              setNotice('Contato pelo WhatsApp confirmado.')
            }}
          >
            <p>Confirme que você enviou esta mensagem pelo WhatsApp.</p>
            <p className="inset contact-message">{confirming.message}</p>
            <label className="form-field">
              <span>Próximo follow-up (opcional)</span>
              <input
                type="date"
                value={followUp}
                onChange={(event) => setFollowUp(event.target.value)}
              />
            </label>
            <div className="actions wrap">
              <button
                type="button"
                className="button"
                onClick={() => setConfirming(undefined)}
              >
                Cancelar
              </button>
              <button className="button primary">Registrar contato</button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  )
}
