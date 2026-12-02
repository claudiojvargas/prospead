import { create } from 'zustand'
import {
  createJSONStorage,
  persist,
  type StateStorage,
} from 'zustand/middleware'
import { defaultTemplates, defaultWeights } from '../config/catalog'
import {
  backupSchema,
  settingsSchema,
  type Company,
  type Overlay,
  type Settings,
} from '../schemas/prospect'
import {
  addDays,
  dateISO,
  effectiveOverlay,
  stageOf,
  validationOf,
} from '../services/business'

export function defaults(): Settings {
  return {
    overlays: {},
    theme: 'dark',
    collapsed: false,
    showDemo: true,
    view: 'table',
    pipelineView: 'kanban',
    columns: [],
    reviewedDuplicates: [],
    pageSize: 10,
    weights: defaultWeights,
    goal: {
      amount: 15000,
      start: dateISO(),
      end: dateISO(addDays(new Date(), 14)),
    },
    templates: defaultTemplates,
  }
}
type Workspace = {
  data: Settings
  configure: (next: Partial<Settings>) => void
  update: (company: Company, next: Partial<Overlay>, note?: string) => void
  bulkUpdate: (companies: Company[], next: Partial<Overlay>) => void
  exportBackup: () => { version: 1; data: Settings }
  restoreBackup: (backup: unknown) => void
}

function updateOverlay(
  c: Company,
  current: Settings['overlays'],
  next: Partial<Overlay>,
  note?: string,
) {
  const previous = effectiveOverlay(c, current)
  const updated = { ...previous, ...next }
  const events: string[] = []
  if (stageOf(updated) !== stageOf(previous)) {
    events.push(
      'Etapa comercial: ' + stageOf(previous) + ' → ' + stageOf(updated),
    )
  }
  if (
    updated.stage === 'Contato realizado' &&
    previous.stage !== updated.stage
  ) {
    updated.firstContact ??= dateISO()
    updated.lastContact = dateISO()
    events.push('Contato registrado')
  }
  if (validationOf(updated) !== validationOf(previous))
    events.push('Validação: ' + validationOf(updated))
  if (updated.proposal !== previous.proposal && updated.proposal != null)
    events.push('Valor de proposta atualizado')
  if (updated.followUp !== previous.followUp && updated.followUp)
    events.push('Follow-up agendado para ' + updated.followUp)
  if (note?.trim()) events.push(note.trim())
  const at = new Date().toISOString()
  if (events.length)
    updated.history = [
      ...(previous.history ?? []),
      ...events.map((text) => ({ at, text })),
    ]
  return updated
}

export function createWorkspace(storage: StateStorage = localStorage) {
  return create<Workspace>()(
    persist(
      (set, get) => ({
        data: defaults(),
        configure: (next) =>
          set((state) => ({ data: { ...state.data, ...next } })),
        update: (company, next, note) =>
          set((state) => ({
            data: {
              ...state.data,
              overlays: {
                ...state.data.overlays,
                [company.id]: updateOverlay(
                  company,
                  state.data.overlays,
                  next,
                  note,
                ),
              },
            },
          })),
        bulkUpdate: (companies, next) =>
          set((state) => {
            const overlays = { ...state.data.overlays }
            for (const company of companies)
              overlays[company.id] = updateOverlay(company, overlays, next)
            return { data: { ...state.data, overlays } }
          }),
        exportBackup: () => ({ version: 1, data: get().data }),
        restoreBackup: (input) => {
          const backup = backupSchema.parse(input)
          set({ data: backup.data })
        },
      }),
      {
        name: 'prospecthub-workspace',
        version: 1,
        storage: createJSONStorage(() => storage),
        partialize: (state) => ({ data: state.data }),
        merge: (persisted, current) => {
          const candidate =
            persisted && typeof persisted === 'object' && 'data' in persisted
              ? persisted.data
              : null
          const parsed = settingsSchema.safeParse(candidate)
          return parsed.success ? { ...current, data: parsed.data } : current
        },
      },
    ),
  )
}
const temporary = new Map<string, string>()
const fallback: StateStorage = {
  getItem: (name) => temporary.get(name) ?? null,
  setItem: (name, value) => {
    temporary.set(name, value)
  },
  removeItem: (name) => {
    temporary.delete(name)
  },
}
export const useWorkspace = createWorkspace(
  typeof localStorage === 'undefined' ? fallback : localStorage,
)
