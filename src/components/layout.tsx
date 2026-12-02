import { useEffect, useState, type ReactNode } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import {
  ArrowDownToLine,
  ArrowUpRight,
  AudioLines,
  Building2,
  ChartNoAxesCombined,
  ChevronRight,
  CircleHelp,
  Command,
  Database,
  FlaskConical,
  Kanban,
  LayoutDashboard,
  ListChecks,
  Menu,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Settings,
  Sun,
  Target,
  Users,
  X,
} from 'lucide-react'
import { useWorkspace } from '../stores/workspace'
import { useProspects } from '../hooks/use-prospects'
import { companyName } from '../services/business'
import { key } from '../services/prospect-loader'
import { CompanyLink, Empty, IconButton, Modal } from './ui'

const sections = [
  {
    label: 'WORKSPACE',
    links: [
      { path: '/', label: 'Visão geral', icon: LayoutDashboard },
      { path: '/empresas', label: 'Empresas', icon: Building2 },
      { path: '/validacao', label: 'Validação', icon: ListChecks },
      { path: '/pipeline', label: 'Pipeline', icon: Kanban },
      { path: '/contatos', label: 'Contatos', icon: Users },
    ],
  },
  {
    label: 'INTELIGÊNCIA',
    links: [
      { path: '/metas', label: 'Metas financeiras', icon: Target },
      { path: '/relatorios', label: 'Relatórios', icon: ChartNoAxesCombined },
      { path: '/fontes', label: 'Fontes de dados', icon: Database },
    ],
  },
]
export function Brand() {
  return (
    <Link to="/" aria-label="ProspectHub, visão geral" className="brand">
      <span className="brand-icon">
        <AudioLines size={21} />
      </span>
      <span className="brand-name">
        Prospect<span>Hub</span>
        <small>INTELIGÊNCIA COMERCIAL</small>
      </span>
    </Link>
  )
}
export function Layout({ children }: { children: ReactNode }) {
  const { data, entries, isDemo } = useProspects()
  const configure = useWorkspace((s) => s.configure)
  const location = useLocation()
  const navigate = useNavigate()
  const [search, setSearch] = useState(false)
  const [query, setQuery] = useState('')
  const [mobile, setMobile] = useState(false)
  const [about, setAbout] = useState(false)
  const route = '/' + (location.pathname.split('/')[1] ?? '')
  const isDetail = location.pathname.startsWith('/empresas/')
  const current = sections.flatMap((s) => s.links).find((l) => l.path === route)
  const results = entries
    .filter(({ company }) =>
      key(
        [
          companyName(company),
          company.city,
          company.segment,
          company.cnpj,
        ].join(' '),
      ).includes(key(query)),
    )
    .slice(0, 8)
  const [searchPath, setSearchPath] = useState(location.key)
  const [lastMobilePath, setLastMobilePath] = useState(location.key)
  const searchOpen = search && searchPath === location.key
  const mobileOpen = mobile && lastMobilePath === location.key
  const openSearch = () => {
    setSearchPath(location.key)
    setQuery('')
    setSearch(true)
  }
  useEffect(() => {
    document.documentElement.dataset.theme = data.theme
  }, [data.theme])
  useEffect(() => {
    const listener = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setSearchPath(location.key)
        setQuery('')
        setSearch((prev) => (searchPath === location.key ? !prev : true))
      }
    }
    window.addEventListener('keydown', listener)
    return () => window.removeEventListener('keydown', listener)
  }, [location.key, searchPath])
  return (
    <div
      className={
        'app-shell ' +
        (data.collapsed ? 'collapsed ' : '') +
        (mobileOpen ? 'mobile-open' : '')
      }
    >
      {mobileOpen && (
        <button
          className="mobile-overlay"
          aria-label="Fechar menu"
          onClick={() => setMobile(false)}
        />
      )}
      <aside className="sidebar">
        <div className="sidebar-brand">
          <Brand />
          <IconButton
            className="desktop-toggle"
            label={data.collapsed ? 'Expandir menu' : 'Recolher menu'}
            onClick={() => configure({ collapsed: !data.collapsed })}
          >
            {data.collapsed ? (
              <PanelLeftOpen size={16} />
            ) : (
              <PanelLeftClose size={16} />
            )}
          </IconButton>
          <IconButton
            className="mobile-close"
            label="Fechar menu"
            onClick={() => setMobile(false)}
          >
            <X size={17} />
          </IconButton>
        </div>
        <div className="side-body">
          {sections.map((section) => (
            <div className="nav-section" key={section.label}>
              <p>{section.label}</p>
              {section.links.map(({ path, label, icon: Icon }) => (
                <NavLink
                  key={path}
                  end={path === '/'}
                  to={path}
                  title={label}
                  className="nav-link"
                >
                  <Icon size={17} />
                  <span>{label}</span>
                </NavLink>
              ))}
            </div>
          ))}
          <div className="nav-section">
            <p>PREFERÊNCIAS</p>
            <NavLink
              title="Configurações"
              to="/configuracoes"
              className="nav-link"
            >
              <Settings size={17} />
              <span>Configurações</span>
            </NavLink>
          </div>
        </div>
        <div className="sidebar-footer">
          <button
            title="Ajuda e atalhos"
            className="nav-link"
            onClick={() => setAbout(true)}
          >
            <CircleHelp size={17} />
            <span>Ajuda e atalhos</span>
            <ArrowUpRight className="help-arrow" size={13} />
          </button>
          <Link
            className="workspace-link"
            to="/configuracoes"
            title="Workspace local"
          >
            <span className="workspace-icon">PH</span>
            <span>
              <strong>Meu workspace</strong>
              <small>
                <i /> Armazenamento local
              </small>
            </span>
            <ChevronRight className="workspace-arrow" size={15} />
          </Link>
        </div>
      </aside>
      <div className="main-shell">
        <header className="topbar">
          <div className="breadcrumbs">
            <IconButton
              className="mobile-menu"
              label="Abrir menu"
              onClick={() => {
                setLastMobilePath(location.key)
                setMobile(true)
              }}
            >
              <Menu size={20} />
            </IconButton>
            <Link to="/">Workspace</Link>
            <ChevronRight size={13} />
            {isDetail ? (
              <>
                <Link to="/empresas">Empresas</Link>
                <ChevronRight size={13} />
                <strong>Detalhes</strong>
              </>
            ) : (
              <strong>
                {current?.label ??
                  (route === '/configuracoes' ? 'Configurações' : 'Página')}
              </strong>
            )}
          </div>
          <div className="actions top-actions">
            {isDemo && (
              <Link
                className="demo-indicator"
                to="/configuracoes"
                title="Dados fictícios de demonstração"
              >
                <FlaskConical size={13} />
                <span>Demonstração</span>
              </Link>
            )}
            <button
              className="search-trigger"
              onClick={openSearch}
              aria-label="Buscar empresas"
            >
              <Search size={15} />
              <span>Buscar…</span>
              <kbd>
                <Command size={10} /> K
              </kbd>
            </button>
            <IconButton
              label={
                data.theme === 'dark'
                  ? 'Ativar tema claro'
                  : 'Ativar tema escuro'
              }
              onClick={() =>
                configure({ theme: data.theme === 'dark' ? 'light' : 'dark' })
              }
            >
              {data.theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}
            </IconButton>
          </div>
        </header>
        <main className="main-content">{children}</main>
      </div>
      {searchOpen && (
        <Modal title="Buscar empresas" close={() => setSearch(false)}>
          <form
            onSubmit={(e) => {
              e.preventDefault()
              navigate('/empresas?q=' + encodeURIComponent(query))
              setSearch(false)
            }}
          >
            <div className="search-field">
              <Search size={17} />
              <input
                autoFocus
                placeholder="Nome, cidade, segmento ou CNPJ"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
              <button className="button primary">Buscar</button>
            </div>
          </form>
          <div className="search-results">
            {results.map(({ company }) => (
              <CompanyLink
                key={company.id}
                company={company}
                subtitle={company.city}
              />
            ))}
          </div>
          {!results.length && <Empty />}
        </Modal>
      )}
      {about && (
        <Modal title="Ajuda e atalhos" close={() => setAbout(false)}>
          <div className="stack">
            <p>
              <kbd>Ctrl</kbd> / <kbd>⌘</kbd> + <kbd>K</kbd> abre a busca global.
            </p>
            <p>
              Na validação, use as setas para navegar, <kbd>V</kbd> para
              validar, <kbd>D</kbd> para descartar e <kbd>R</kbd> para revisar.
            </p>
            <Link
              className="button"
              to="/configuracoes"
              onClick={() => setAbout(false)}
            >
              <ArrowDownToLine size={15} /> Gerenciar backup
            </Link>
          </div>
        </Modal>
      )}
    </div>
  )
}
