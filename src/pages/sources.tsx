import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowUpRight, Clipboard, FileJson, GitMerge } from 'lucide-react'
import {
  Badge,
  CompanyLink,
  Empty,
  IconButton,
  Info,
  JsonCode,
  Modal,
  PanelHeader,
  SectionHeader,
  copyText,
} from '../components/ui'
import { catalog } from '../data/catalog'
import { useProspects } from '../hooks/use-prospects'
import { dateLabel } from '../services/business'
import { useWorkspace } from '../stores/workspace'

const filename = (path: string) => path.replace('/src/data/prospects/', '')
export default function Sources() {
  const { companies } = useProspects()
  const [open, setOpen] = useState<string>()
  const [status, setStatus] = useState('')
  const [showResolved, setShowResolved] = useState(false)
  const reviewed = useWorkspace((s) => s.data.reviewedDuplicates)
  const configure = useWorkspace((s) => s.configure)
  const source = catalog.sources.find((s) => s.file === open)
  const byId = new Map(companies.map((c) => [c.id, c]))
  const possible = catalog.possible.filter(
    ([a, b]) => byId.has(a) && byId.has(b),
  )
  const displayed = possible.filter(
    (pair) => showResolved || !reviewed.includes(JSON.stringify(pair)),
  )
  return (
    <div className="page-stack">
      <SectionHeader
        title="Fontes de dados"
        description="Acompanhe a qualidade e a origem das pesquisas carregadas."
      />
      <Info title="Como adicionar pesquisas">
        <p>
          Adicione o JSON em <code>src/data/prospects/</code> ou em uma
          subpasta. O Vite descobre os arquivos automaticamente em
          desenvolvimento. Em produção, compile e publique novamente a
          aplicação.
        </p>
      </Info>
      <section className="panel">
        <PanelHeader
          title="Arquivos de pesquisa"
          description={catalog.sources.length + ' arquivos encontrados'}
        />
        {catalog.sources.length ? (
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Arquivo</th>
                  <th>Cidade predominante</th>
                  <th>Data da pesquisa</th>
                  <th>Registros</th>
                  <th>Válidos</th>
                  <th>Inválidos</th>
                  <th>Duplicidades</th>
                  <th>Ações</th>
                </tr>
              </thead>
              <tbody>
                {catalog.sources.map((s) => (
                  <tr key={s.file}>
                    <td>
                      <div className="actions">
                        <FileJson size={16} />
                        <strong>{filename(s.file)}</strong>
                        {s.demo && <Badge tone="purple">Demonstração</Badge>}
                      </div>
                    </td>
                    <td>{s.city ?? '—'}</td>
                    <td>{dateLabel(s.date)}</td>
                    <td>{s.total}</td>
                    <td>{s.valid}</td>
                    <td>{s.invalid}</td>
                    <td>{s.duplicates}</td>
                    <td>
                      <div className="actions">
                        <IconButton
                          label={'Ver conteúdo de ' + filename(s.file)}
                          onClick={() => {
                            setOpen(s.file)
                            setStatus('')
                          }}
                        >
                          <FileJson size={16} />
                        </IconButton>
                        {companies.some((c) => c.files.includes(s.file)) && (
                          <Link
                            className="icon-button"
                            aria-label={'Abrir empresas de ' + filename(s.file)}
                            to={
                              '/empresas?fonte=' +
                              encodeURIComponent(filename(s.file))
                            }
                          >
                            <ArrowUpRight size={16} />
                          </Link>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <Empty title="Nenhum arquivo de pesquisa" />
        )}
      </section>
      <section className="panel">
        <PanelHeader
          title="Possíveis duplicidades"
          description="Revise identidades semelhantes e empresas que compartilham um domínio."
        >
          <label className="checkbox-label">
            <input
              type="checkbox"
              checked={showResolved}
              onChange={(e) => setShowResolved(e.target.checked)}
            />{' '}
            Mostrar revisadas
          </label>
        </PanelHeader>
        {displayed.length ? (
          <div className="panel-body stack">
            {displayed.map((pair) => {
              const [a, b] = pair
              const id = JSON.stringify(pair)
              const done = reviewed.includes(id)
              return (
                <div className="duplicate-row" key={id}>
                  <CompanyLink
                    company={byId.get(a)!}
                    subtitle={byId.get(a)!.city}
                  />
                  <GitMerge size={17} />
                  <CompanyLink
                    company={byId.get(b)!}
                    subtitle={byId.get(b)!.city}
                  />
                  <button
                    className="button"
                    onClick={() =>
                      configure({
                        reviewedDuplicates: done
                          ? reviewed.filter((v) => v !== id)
                          : [...reviewed, id],
                      })
                    }
                  >
                    {done ? 'Reabrir revisão' : 'Marcar como revisada'}
                  </button>
                </div>
              )
            })}
          </div>
        ) : (
          <Empty title="Nenhuma duplicidade pendente" />
        )}
      </section>
      {source && (
        <Modal title={filename(source.file)} close={() => setOpen(undefined)}>
          <div className="stack">
            <div className="inline-between">
              <span className="muted" role="status">
                {status || source.total + ' registros'}
              </span>
              <button
                className="button"
                onClick={() =>
                  void copyText(JSON.stringify(source.raw, null, 2))
                    .then(() => setStatus('JSON copiado.'))
                    .catch(() => setStatus('Não foi possível copiar.'))
                }
              >
                <Clipboard size={15} /> Copiar JSON
              </button>
            </div>
            {source.errors.length > 0 && (
              <Info title="Erros de processamento">
                <ul>
                  {source.errors.map((v) => (
                    <li key={v}>{v}</li>
                  ))}
                </ul>
              </Info>
            )}
            <JsonCode value={source.raw} />
          </div>
        </Modal>
      )}
    </div>
  )
}
