import { useMemo } from 'react'
import { catalog } from '../data/catalog'
import { useWorkspace } from '../stores/workspace'
import { effectiveOverlay } from '../services/business'

const demoCompanies = catalog.companies.filter((c) => c.demo)
const realCompanies = catalog.companies.filter((c) => !c.demo)
export function useProspects() {
  const data = useWorkspace((s) => s.data)
  const isDemo =
    realCompanies.length === 0 && demoCompanies.length > 0 && data.showDemo
  const companies = isDemo ? demoCompanies : realCompanies
  const entries = useMemo(
    () =>
      companies.map((company) => ({
        company,
        overlay: effectiveOverlay(company, data.overlays),
      })),
    [companies, data.overlays],
  )
  return { entries, companies, data, isDemo }
}
export type Entry = ReturnType<typeof useProspects>['entries'][number]
