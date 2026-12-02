import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Building2,
  CheckCheck,
  DatabaseBackup,
  Kanban,
  ListFilter,
  MessageCircle,
} from 'lucide-react'
import { PanelHeader, SectionHeader, Select } from '../components/ui'
import { ExportButton } from '../components/export-button'
import { useProspects } from '../hooks/use-prospects'
import {
  currency,
  stageOf,
  sumKnown,
  ticketOf,
  validationOf,
} from '../services/business'
import { Distribution } from '../components/dashboard-charts'
import { stages } from '../schemas/prospect'

export default function Reports() {
  const { entries } = useProspects()
  const [city, setCity] = useState('')
  const [stage, setStage] = useState('')
  const filtered = entries.filter(
    (e) =>
      (!city || city === e.company.city) &&
      (!stage || stage === stageOf(e.overlay)),
  )
  const cards = [
    {
      title: 'Todas as empresas',
      icon: Building2,
      rows: entries,
      description: 'Base consolidada de empresas e dados complementares.',
    },
    {
      title: 'Resultados filtrados',
      icon: ListFilter,
      rows: filtered,
      description: 'Empresas que correspondem aos filtros abaixo.',
    },
    {
      title: 'Empresas validadas',
      icon: CheckCheck,
      rows: entries.filter((e) => validationOf(e.overlay) === 'Validada'),
      description: 'Registros que passaram pela validação manual.',
    },
    {
      title: 'Prontas para contato',
      icon: MessageCircle,
      rows: entries.filter((e) => stageOf(e.overlay) === 'Pronto para contato'),
      description: 'Empresas disponíveis para abordagem comercial.',
    },
    {
      title: 'Pipeline comercial',
      icon: Kanban,
      rows: entries,
      description: 'Etapas, valores, contatos e próximos follow-ups.',
    },
  ]
  return (
    <div className="page-stack">
      <SectionHeader
        title="Relatórios"
        description="Analise o funil e exporte os dados para usar em outras ferramentas."
      />
      <section className="panel">
        <PanelHeader
          title="Filtros do relatório"
          description={
            filtered.length +
            ' empresas · ' +
            currency(
              sumKnown(filtered.map((e) => ticketOf(e.company, e.overlay))),
            ) +
            ' em tickets estimados'
          }
        />
        <div className="panel-body actions wrap">
          <Select
            label="Cidade"
            value={city}
            empty="Todas as cidades"
            options={[
              ...new Set(entries.flatMap((e) => e.company.city ?? [])),
            ].sort()}
            onChange={setCity}
          />
          <Select
            label="Etapa comercial"
            value={stage}
            options={stages}
            empty="Todas as etapas"
            onChange={setStage}
          />
        </div>
      </section>
      <div className="chart-grid">
        {cards.map(({ title, icon: Icon, rows, description }) => (
          <section className="panel" key={title}>
            <PanelHeader title={title} description={description}>
              <span className="metric-icon purple">
                <Icon size={17} />
              </span>
            </PanelHeader>
            <div className="panel-body inline-between">
              <span className="muted">{rows.length} registros</span>
              <ExportButton
                entries={rows}
                name={
                  'prospecthub-' +
                  title
                    .toLowerCase()
                    .normalize('NFD')
                    .replace(/\p{Diacritic}/gu, '')
                    .replaceAll(' ', '-')
                }
              />
            </div>
          </section>
        ))}
        <section className="panel">
          <PanelHeader
            title="Backup do workspace"
            description="Validações, histórico, preferências e metas locais."
          >
            <span className="metric-icon blue">
              <DatabaseBackup size={17} />
            </span>
          </PanelHeader>
          <div className="panel-body">
            <Link className="button" to="/configuracoes">
              Gerenciar backup
            </Link>
          </div>
        </section>
      </div>
      <section className="panel">
        <PanelHeader title="Distribuição do funil" />
        <Distribution
          values={stages.map((name) => ({
            name,
            value: filtered.filter((e) => stageOf(e.overlay) === name).length,
          }))}
        />
      </section>
    </div>
  )
}
