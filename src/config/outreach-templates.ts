export const outreachVariables = [
  'empresa',
  'responsavel',
  'cidade',
  'estado',
  'segmento',
  'site',
  'problema',
  'descricao_problema',
  'gravidade',
  'oportunidade',
  'servico',
  'nome_remetente',
] as const
export type OutreachVariable = (typeof outreachVariables)[number]

export const templateCategories = [
  'Primeiro contato',
  'Follow-up',
  'Personalizada',
] as const
export type OutreachTemplate = {
  id: string
  name: string
  category: (typeof templateCategories)[number]
  problemTypes: readonly string[]
  body: string
  variables: readonly OutreachVariable[]
  available: boolean
}

const firstContact = (
  id: string,
  name: string,
  problemTypes: string[],
  paragraphs: string[],
): OutreachTemplate => ({
  id,
  name,
  category: 'Primeiro contato',
  problemTypes,
  body: ['Olá, tudo bem?', ...paragraphs].join('\n\n'),
  variables: ['empresa', 'responsavel'],
  available: true,
})

export const consultativeTemplate = firstContact(
  'abordagem_consultiva',
  'Abordagem consultiva geral',
  [],
  [
    'Sou desenvolvedor e gostaria de conversar sobre a presença digital da {{empresa}}.',
    'Posso compartilhar algumas ideias que podem facilitar a experiência dos clientes de vocês?',
  ],
)

export const outreachTemplates: readonly OutreachTemplate[] = [
  firstContact(
    'site_indisponivel',
    'Site indisponível',
    ['site_indisponivel'],
    [
      'Tentei acessar o site da {{empresa}} e identifiquei que ele não está carregando corretamente.',
      'Isso pode dificultar o acesso de potenciais clientes aos serviços de vocês.',
      'Sou desenvolvedor e gostaria de mostrar o que encontrei.',
      'Posso te enviar uma demonstração rápida por aqui?',
    ],
  ),
  firstContact(
    'layout_desatualizado',
    'Layout e usabilidade',
    ['layout_desatualizado'],
    [
      'Estive analisando o site da {{empresa}} e identifiquei alguns pontos que podem estar dificultando a conversão de visitantes em pedidos de orçamento.',
      'O interessante é que algumas melhorias podem ser realizadas sem necessariamente reconstruir todo o site.',
      'Posso te mostrar o que identifiquei?',
    ],
  ),
  firstContact(
    'baixa_performance',
    'Baixa performance',
    ['performance_ruim', 'baixa_performance', 'excesso_requisicoes'],
    [
      'Durante uma análise do site da {{empresa}}, identifiquei pontos relacionados à velocidade de carregamento que podem prejudicar a experiência de quem acessa o site.',
      'Existem possibilidades de melhoria que podem tornar essa navegação mais rápida.',
      'Posso compartilhar o que encontrei?',
    ],
  ),
  firstContact(
    'nao_responsivo',
    'Responsividade',
    ['site_nao_responsivo', 'nao_responsivo'],
    [
      'Estive analisando o site da {{empresa}} pelo celular e identifiquei algumas dificuldades na navegação.',
      'Isso pode interferir na experiência de potenciais clientes que procuram pelos serviços de vocês utilizando dispositivos móveis.',
      'Posso te mostrar onde identifiquei esse problema?',
    ],
  ),
  firstContact(
    'erro_ssl',
    'Erro de SSL',
    ['problemas_ssl', 'erro_ssl'],
    [
      'Ao acessar o site da {{empresa}}, identifiquei um problema relacionado ao certificado de segurança.',
      'Dependendo do navegador, isso pode gerar avisos de segurança e fazer com que visitantes desistam de acessar o site.',
      'Posso te mostrar o que encontrei?',
    ],
  ),
  firstContact(
    'links_quebrados',
    'Links quebrados',
    ['links_quebrados'],
    [
      'Durante uma análise do site da {{empresa}}, identifiquei alguns links que não estão funcionando corretamente.',
      'Dependendo da página, isso pode dificultar o acesso de potenciais clientes a informações importantes.',
      'Posso te mostrar onde encontrei esse problema?',
    ],
  ),
  firstContact(
    'falha_atendimento',
    'Fluxo de atendimento',
    ['falhas_atendimento', 'falha_atendimento'],
    [
      'Analisei o caminho que um potencial cliente percorre para entrar em contato com a {{empresa}} e identifiquei um ponto que pode estar dificultando a solicitação de orçamentos.',
      'Existe uma possibilidade de simplificar esse processo e facilitar a chegada de novos contatos.',
      'Posso te mostrar onde identifiquei essa dificuldade?',
    ],
  ),
  firstContact(
    'erro_checkout',
    'Loja virtual',
    ['loja_virtual_com_erros', 'checkout_com_falhas', 'erro_checkout'],
    [
      'Durante uma análise da loja virtual da {{empresa}}, identifiquei um problema que pode interferir na jornada de compra dos clientes.',
      'Dependendo da frequência com que isso acontece, pode representar oportunidades de venda perdidas.',
      'Posso te enviar uma demonstração do problema que encontrei?',
    ],
  ),
  firstContact(
    'problemas_seo',
    'SEO',
    ['problemas_seo'],
    [
      'Estive analisando a presença digital da {{empresa}} e identifiquei alguns pontos de melhoria na estrutura do site que podem beneficiar sua visibilidade nos buscadores.',
      'Posso compartilhar o que encontrei?',
    ],
  ),
  firstContact(
    'falha_integracao',
    'Integrações',
    ['ausencia_integracao', 'falha_integracao'],
    [
      'Durante uma análise do ambiente digital da {{empresa}}, identifiquei uma dificuldade relacionada à integração entre algumas funcionalidades.',
      'Isso pode interferir na experiência dos clientes ou no fluxo operacional da empresa.',
      'Posso te mostrar o que identifiquei?',
    ],
  ),
  consultativeTemplate,
  {
    id: 'follow_up_inicial',
    name: 'Follow-up inicial',
    category: 'Follow-up',
    problemTypes: [],
    body: 'Olá, tudo bem?\n\nPassando rapidamente para retomar meu contato anterior.\n\nGostaria de compartilhar uma observação específica sobre a presença digital da {{empresa}}.\n\nPosso te enviar os detalhes por aqui?',
    variables: ['empresa', 'responsavel'],
    available: true,
  },
  {
    id: 'follow_up_final',
    name: 'Follow-up final',
    category: 'Follow-up',
    problemTypes: [],
    body: 'Olá, tudo bem?\n\nEstou retomando meu contato pela última vez para verificar se existe interesse em conversar sobre as possibilidades de melhoria que identifiquei na {{empresa}}.\n\nCaso seja um assunto relevante para vocês neste momento, fico à disposição.',
    variables: ['empresa', 'responsavel'],
    available: true,
  },
  {
    id: 'personalizada',
    name: 'Mensagem personalizada',
    category: 'Personalizada',
    problemTypes: [],
    body: '',
    variables: outreachVariables,
    available: true,
  },
]
