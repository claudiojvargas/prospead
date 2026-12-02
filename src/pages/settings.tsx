import { useRef, useState } from 'react'
import { Download, HardDrive, Moon, Save, Sun, Upload } from 'lucide-react'
import { Info, Modal, PanelHeader, SectionHeader } from '../components/ui'
import { criteriaLabels, defaultWeights } from '../config/catalog'
import {
  backupSchema,
  weightKeys,
  weightSchema,
  type Settings,
} from '../schemas/prospect'
import { dateISO } from '../services/business'
import { download, serializeBackup } from '../services/export'
import { useWorkspace } from '../stores/workspace'

export default function SettingsPage() {
  const data = useWorkspace((s) => s.data)
  const configure = useWorkspace((s) => s.configure)
  const restore = useWorkspace((s) => s.restoreBackup)
  const [weights, setWeights] = useState(data.weights)
  const [pending, setPending] = useState<Settings>()
  const [feedback, setFeedback] = useState('')
  const [weightStatus, setWeightStatus] = useState('')
  const input = useRef<HTMLInputElement>(null)
  const read = async (file: File) => {
    try {
      const parsed = backupSchema.parse(JSON.parse(await file.text()))
      setPending(parsed.data)
      setFeedback('')
    } catch {
      setFeedback('Arquivo inválido ou versão de backup incompatível.')
    }
  }
  return (
    <div className="page-stack">
      <SectionHeader
        title="Configurações"
        description="Personalize seu workspace e gerencie os dados salvos neste navegador."
      />
      <section className="panel">
        <PanelHeader title="Preferências da interface" />
        <div className="panel-body stack">
          <div className="settings-row">
            <div>
              <strong>Aparência</strong>
              <p>Escolha o tema do workspace.</p>
            </div>
            <div className="segmented">
              <button
                aria-pressed={data.theme === 'light'}
                className={data.theme === 'light' ? 'active' : ''}
                onClick={() => configure({ theme: 'light' })}
              >
                <Sun size={16} /> Claro
              </button>
              <button
                aria-pressed={data.theme === 'dark'}
                className={data.theme === 'dark' ? 'active' : ''}
                onClick={() => configure({ theme: 'dark' })}
              >
                <Moon size={16} /> Escuro
              </button>
            </div>
          </div>
          <div className="settings-row">
            <div>
              <strong>Dados de demonstração</strong>
              <p>
                Exibe os exemplos fictícios quando ainda não há pesquisas reais.
              </p>
            </div>
            <label className="checkbox-label">
              <input
                type="checkbox"
                checked={data.showDemo}
                onChange={(e) => configure({ showDemo: e.target.checked })}
              />{' '}
              Exibir exemplos
            </label>
          </div>
          <div className="settings-row">
            <div>
              <strong>Menu lateral</strong>
              <p>Recolha o menu para liberar espaço na tela.</p>
            </div>
            <label className="checkbox-label">
              <input
                type="checkbox"
                checked={data.collapsed}
                onChange={(e) => configure({ collapsed: e.target.checked })}
              />{' '}
              Recolher menu
            </label>
          </div>
        </div>
      </section>
      <section className="panel">
        <PanelHeader
          title="Score de oportunidade"
          description="Defina o peso relativo de cada critério conhecido."
        />
        <div className="panel-body">
          <form
            className="stack"
            onSubmit={(e) => {
              e.preventDefault()
              const v = weightSchema.safeParse(weights)
              if (v.success) {
                configure({ weights: v.data })
                setWeightStatus('Pesos atualizados.')
              } else
                setWeightStatus(
                  'Configure pelo menos um peso positivo e respeite os limites.',
                )
            }}
          >
            <div className="form-grid">
              {weightKeys.map((k) => (
                <label key={k} className="form-field">
                  <span>
                    {criteriaLabels[k]} (até {defaultWeights[k]})
                  </span>
                  <input
                    type="number"
                    min="0"
                    max={defaultWeights[k]}
                    step="1"
                    value={weights[k]}
                    onChange={(e) =>
                      setWeights({ ...weights, [k]: Number(e.target.value) })
                    }
                  />
                </label>
              ))}
            </div>
            <div className="actions">
              <button className="button primary">
                <Save size={16} /> Salvar pesos
              </button>
              <button
                type="button"
                className="button"
                onClick={() => {
                  setWeights(defaultWeights)
                  configure({ weights: defaultWeights })
                  setWeightStatus('Pesos padrão restaurados.')
                }}
              >
                Restaurar padrão
              </button>
            </div>
            <span role="status">{weightStatus}</span>
          </form>
        </div>
      </section>
      <section className="panel">
        <PanelHeader
          title="Backup e restauração"
          description="Exporte suas alterações locais ou importe um backup do ProspectHub."
        >
          <span className="metric-icon blue">
            <HardDrive size={18} />
          </span>
        </PanelHeader>
        <div className="panel-body stack">
          <Info title="Armazenamento local">
            Limpar os dados do navegador pode remover validações, histórico e
            preferências que você ainda não exportou.
          </Info>
          <div className="actions wrap">
            <button
              className="button primary"
              onClick={() => {
                download(
                  'prospecthub-backup-' + dateISO() + '.json',
                  serializeBackup(data),
                )
                setFeedback('Backup exportado.')
              }}
            >
              <Download size={16} /> Exportar backup
            </button>
            <button className="button" onClick={() => input.current?.click()}>
              <Upload size={16} /> Selecionar backup
            </button>
            <input
              ref={input}
              type="file"
              hidden
              accept=".json,application/json"
              aria-label="Selecionar arquivo de backup"
              onChange={(e) => {
                const file = e.target.files?.[0]
                e.target.value = ''
                if (file) void read(file)
              }}
            />
          </div>
          <div role="status">{feedback}</div>
        </div>
      </section>
      {pending && (
        <Modal title="Restaurar backup" close={() => setPending(undefined)}>
          <div className="stack">
            <p>
              O backup substituirá as validações, o histórico e as preferências
              armazenados neste navegador. Exporte uma cópia dos seus dados
              atuais se quiser preservá-los.
            </p>
            <div className="actions">
              <button
                className="button"
                onClick={() => {
                  download(
                    'prospecthub-backup-' + dateISO() + '.json',
                    serializeBackup(data),
                  )
                }}
              >
                <Download size={15} /> Exportar cópia atual
              </button>
              <button
                className="button primary"
                onClick={() => {
                  restore({ version: 1, data: pending })
                  setWeights(pending.weights)
                  setPending(undefined)
                  setFeedback('Backup restaurado com sucesso.')
                }}
              >
                Restaurar dados locais
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  )
}
