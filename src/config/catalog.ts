import {
  AlertCircle,
  AppWindow,
  Bot,
  Check,
  CircleHelp,
  Clock,
  Code,
  Gauge,
  Globe,
  Headphones,
  Link2,
  Monitor,
  Network,
  Plug,
  Search,
  Shield,
  ShoppingCart,
  Smartphone,
  Unplug,
  Unlink,
  Wallet,
} from 'lucide-react'

export const categories = {
  site_indisponivel: [
    'Site indisponível',
    Globe,
    'Site com indisponibilidade registrada.',
  ],
  empresa_sem_site: [
    'Empresa sem site',
    Unplug,
    'Ausência de site institucional identificado.',
  ],
  layout_desatualizado: [
    'Layout desatualizado',
    Monitor,
    'Interface visual com sinais de desatualização.',
  ],
  site_nao_responsivo: [
    'Site não responsivo',
    Smartphone,
    'Layout inadequado para diferentes tamanhos de tela.',
  ],
  performance_ruim: [
    'Performance ruim',
    Gauge,
    'Carregamento ou interação lentos.',
  ],
  excesso_requisicoes: [
    'Excesso de requisições',
    Network,
    'Volume elevado de requisições na página.',
  ],
  links_quebrados: [
    'Links quebrados',
    Unlink,
    'Navegação para destinos indisponíveis.',
  ],
  problemas_seo: [
    'Problemas de SEO',
    Search,
    'Limitações de indexação ou otimização orgânica.',
  ],
  problemas_acessibilidade: [
    'Problemas de acessibilidade',
    AlertCircle,
    'Barreiras ao uso por diferentes públicos.',
  ],
  problemas_ssl: [
    'Problemas de SSL',
    Shield,
    'Falhas no certificado ou na conexão HTTPS.',
  ],
  loja_virtual_com_erros: [
    'Loja virtual com erros',
    ShoppingCart,
    'Falhas nas funcionalidades de e-commerce.',
  ],
  checkout_com_falhas: [
    'Checkout com falhas',
    Wallet,
    'Dificuldades durante a conclusão da compra.',
  ],
  falhas_atendimento: [
    'Falhas no atendimento',
    Headphones,
    'Problemas no fluxo de atendimento.',
  ],
  ausencia_automacao: [
    'Ausência de automação',
    Bot,
    'Atividades repetitivas com potencial de automação.',
  ],
  processos_manuais: [
    'Processos manuais',
    Clock,
    'Fluxos operacionais dependentes de trabalho manual.',
  ],
  sistemas_desatualizados: [
    'Sistemas desatualizados',
    Code,
    'Soluções legadas que demandam atualização.',
  ],
  ausencia_integracao: [
    'Ausência de integração',
    Plug,
    'Sistemas sem intercâmbio adequado de informações.',
  ],
  oportunidade_landing_page: [
    'Oportunidade de landing page',
    AppWindow,
    'Página voltada a uma oferta ou campanha.',
  ],
  oportunidade_sistema_personalizado: [
    'Oportunidade de sistema personalizado',
    Link2,
    'Necessidade que pode ser atendida por software dedicado.',
  ],
  outros: [
    'Outros',
    CircleHelp,
    'Outros problemas ou oportunidades registrados.',
  ],
} as const

export const category = (type: string) =>
  categories[type as keyof typeof categories] ??
  ([
    type.replaceAll('_', ' ').replace(/^./, (l) => l.toUpperCase()),
    Check,
    'Categoria informada pela pesquisa.',
  ] as const)

export const defaultWeights = {
  severity: 30,
  urgency: 20,
  financial: 20,
  contact: 15,
  ease: 10,
  active: 5,
}
export const criteriaLabels = {
  severity: 'Gravidade dos problemas',
  urgency: 'Urgência comercial',
  financial: 'Potencial financeiro',
  contact: 'Disponibilidade de contato',
  ease: 'Facilidade de implementação',
  active: 'Atividade empresarial',
}

export const defaultTemplates = {
  'Abordagem inicial':
    'Olá, equipe da {{empresa}}! Tudo bem? Identifiquei uma oportunidade relacionada a {{problema}} e gostaria de conversar sobre {{solucao}}.',
  'Oferta de novo site':
    'Olá, {{empresa}}! Gostaria de apresentar uma proposta de site institucional para fortalecer a presença digital em {{cidade}}.',
  'Oferta de otimização':
    'Olá, {{empresa}}! Tenho uma sugestão de otimização para {{problema}}. Podemos conversar?',
  'Oferta de sistema personalizado':
    'Olá, {{empresa}}! Posso compartilhar uma ideia de sistema personalizado para a sua operação?',
  'Oferta de automação':
    'Olá, {{empresa}}! Gostaria de mostrar como uma automação pode simplificar atividades da sua equipe.',
  'Follow-up':
    'Olá, {{empresa}}! Retomo meu contato para saber se podemos conversar sobre {{solucao}}.',
  'Envio de proposta':
    'Olá, {{empresa}}! Gostaria de apresentar a proposta de {{solucao}} e alinhar os próximos passos.',
}
