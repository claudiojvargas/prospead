import { useState } from 'react'
import { ChevronDown, Download } from 'lucide-react'
import type { Entry } from '../hooks/use-prospects'
import { exportEntries, exportFormats } from '../services/export'
import { Modal } from './ui'
import { useWorkspace } from '../stores/workspace'

export function ExportButton({
  entries,
  name = 'prospecthub-empresas',
  label = 'Exportar',
}: {
  entries: Entry[]
  name?: string
  label?: string
}) {
  const [open, setOpen] = useState(false)
  const weights = useWorkspace((s) => s.data.weights)
  return (
    <>
      <button className="button" onClick={() => setOpen(true)}>
        <Download size={15} />
        {label}
        <ChevronDown size={13} />
      </button>
      {open && (
        <Modal title="Exportar registros" close={() => setOpen(false)}>
          <div className="stack">
            <p>
              {entries.length}{' '}
              {entries.length === 1
                ? 'empresa disponível'
                : 'empresas disponíveis'}{' '}
              para exportação.
            </p>
            <div className="actions">
              {exportFormats.map((format) => (
                <button
                  key={format}
                  className="button"
                  onClick={() => {
                    exportEntries(entries, format, name, weights)
                    setOpen(false)
                  }}
                >
                  <Download size={15} />
                  {format}
                </button>
              ))}
            </div>
          </div>
        </Modal>
      )}
    </>
  )
}
