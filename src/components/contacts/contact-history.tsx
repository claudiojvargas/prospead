import { useState } from 'react'
import { Clipboard, MessageCircle, RotateCcw, Save } from 'lucide-react'
import type { OutreachInteraction } from '../../schemas/outreach'
import { Badge, Empty, PanelHeader } from '../ui'

const timestamp = (at: string) => new Date(at).toLocaleString('pt-BR')

export function ContactHistory({
  history,
  onCopy,
  onReuse,
  onConfirm,
  onResponse,
  onNotes,
}: {
  history: OutreachInteraction[]
  onCopy: (message: string) => void
  onReuse: (interaction: OutreachInteraction) => void
  onConfirm: (interaction: OutreachInteraction) => void
  onResponse: (id: string) => void
  onNotes: (id: string, notes: string) => void
}) {
  return (
    <section className="panel">
      <PanelHeader
        title="Histórico de contatos"
        description="Mensagens abertas no WhatsApp e confirmações desta empresa."
      />
      {history.length > 0 ? (
        <div className="panel-body stack">
          {history.map((item) => (
            <details className="inset contact-interaction" key={item.id}>
              <summary>
                <div className="contact-interaction-header">
                  <span>
                    <strong>
                      {item.channel} · {item.templateName}
                    </strong>
                    <small>
                      {timestamp(item.openedAt)}
                      {item.problem ? ' · ' + item.problem : ''}
                    </small>
                  </span>
                  <Badge
                    tone={
                      item.responseAt
                        ? 'blue'
                        : item.confirmedAt
                          ? 'green'
                          : 'neutral'
                    }
                  >
                    {item.responseAt
                      ? 'Resposta recebida'
                      : item.confirmedAt
                        ? 'Contato confirmado'
                        : 'WhatsApp aberto'}
                  </Badge>
                </div>
              </summary>
              <div className="stack contact-interaction-body">
                <p className="contact-message">{item.message}</p>
                <p className="muted">
                  +{item.number}
                  {item.confirmedAt &&
                    ' · Contato confirmado em ' + timestamp(item.confirmedAt)}
                  {item.responseAt &&
                    ' · Resposta registrada em ' + timestamp(item.responseAt)}
                </p>
                <div className="actions wrap">
                  <button
                    className="button"
                    onClick={() => onCopy(item.message)}
                  >
                    <Clipboard size={15} /> Copiar mensagem anterior
                  </button>
                  <button className="button" onClick={() => onReuse(item)}>
                    <RotateCcw size={15} /> Reutilizar mensagem
                  </button>
                  {!item.confirmedAt && (
                    <button className="button" onClick={() => onConfirm(item)}>
                      <MessageCircle size={15} /> Confirmar este contato
                    </button>
                  )}
                  {item.confirmedAt && !item.responseAt && (
                    <button
                      className="button"
                      onClick={() => onResponse(item.id)}
                    >
                      Registrar resposta recebida
                    </button>
                  )}
                </div>
                <InteractionNotes item={item} onNotes={onNotes} />
              </div>
            </details>
          ))}
        </div>
      ) : (
        <Empty
          title="Nenhuma interação registrada"
          text="Ao abrir uma mensagem no WhatsApp, ela aparecerá aqui para confirmação."
        />
      )}
    </section>
  )
}

function InteractionNotes({
  item,
  onNotes,
}: {
  item: OutreachInteraction
  onNotes: (id: string, notes: string) => void
}) {
  const [notes, setNotes] = useState(item.notes ?? '')
  return (
    <form
      className="stack"
      onSubmit={(event) => {
        event.preventDefault()
        onNotes(item.id, notes)
      }}
    >
      <label className="form-field">
        <span>Observações da interação</span>
        <textarea
          rows={2}
          value={notes}
          onChange={(event) => setNotes(event.target.value)}
        />
      </label>
      <button
        className="button contact-action-fit"
        disabled={notes.trim() === (item.notes ?? '')}
      >
        <Save size={15} /> Salvar observações
      </button>
    </form>
  )
}
