import { Component, lazy, Suspense, type ReactNode } from 'react'
import { Link, Route, Routes, useLocation } from 'react-router-dom'
import { Layout } from './components/layout'
import { Empty } from './components/ui'
const Dashboard = lazy(() => import('./pages/dashboard'))
const Companies = lazy(() => import('./pages/companies'))
const Company = lazy(() => import('./pages/company'))
const Validation = lazy(() => import('./pages/validation'))
const Pipeline = lazy(() => import('./pages/pipeline'))
const Contacts = lazy(() => import('./pages/contacts'))
const Goals = lazy(() => import('./pages/goals'))
const Reports = lazy(() => import('./pages/reports'))
const Sources = lazy(() => import('./pages/sources'))
const Settings = lazy(() => import('./pages/settings'))

class ErrorBoundary extends Component<
  { children: ReactNode },
  { error: boolean }
> {
  state = { error: false }
  static getDerivedStateFromError() {
    return { error: true }
  }
  render() {
    return this.state.error ? (
      <Empty
        title="Ocorreu um erro ao abrir a página"
        action={
          <button className="button" onClick={() => window.location.reload()}>
            Recarregar
          </button>
        }
      />
    ) : (
      this.props.children
    )
  }
}
export default function App() {
  const location = useLocation()
  return (
    <Layout>
      <ErrorBoundary key={location.pathname}>
        <Suspense
          fallback={
            <div
              className="loading"
              role="status"
              aria-label="Carregando página"
            >
              <div />
              <div />
              <div />
            </div>
          }
        >
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/empresas" element={<Companies />} />
            <Route path="/empresas/:id" element={<Company />} />
            <Route path="/validacao" element={<Validation />} />
            <Route path="/pipeline" element={<Pipeline />} />
            <Route path="/contatos" element={<Contacts />} />
            <Route path="/metas" element={<Goals />} />
            <Route path="/relatorios" element={<Reports />} />
            <Route path="/fontes" element={<Sources />} />
            <Route path="/configuracoes" element={<Settings />} />
            <Route
              path="*"
              element={
                <Empty
                  title="Página não encontrada"
                  action={
                    <Link className="button" to="/">
                      Voltar à visão geral
                    </Link>
                  }
                />
              }
            />
          </Routes>
        </Suspense>
      </ErrorBoundary>
    </Layout>
  )
}
