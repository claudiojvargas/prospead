# prospead

Painel de inteligência comercial para transformar pesquisas de prospecção em oportunidades de sites, sistemas, integrações e automação. A aplicação é estática e salva os dados complementares no navegador.

## Executar

Use Node.js 22.12 ou mais recente e npm.

```sh
npm ci
npm run dev
```

Em uma máquina remota, use `npm run dev -- --host 0.0.0.0 --port 3000 --strictPort`. Abra o endereço informado pelo Vite. Para verificar ou publicar:

```sh
npm run typecheck
npm run lint
npm test
npm run build
npm run preview
```

Publique o diretório `dist/` em um provedor de hospedagem estática. Configure o retorno de `index.html` para rotas da SPA, inclusive ao acessar diretamente `/empresas/:id`, e preserve o atendimento normal dos arquivos de `assets/`.

## Fluxo de trabalho

| Tela                  | Uso                                                                                                                                                                                                                  |
| --------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Visão geral**       | Indicadores de validação, prioridade e potencial, série temporal, meta financeira e empresas recentes. **Mais indicadores e gráficos** abre as distribuições e o funil.                                              |
| **Empresas**          | Filtros combináveis, seleção múltipla, ordenação, paginação, colunas configuráveis, favoritos, cards e exportação. Abra o nome de uma empresa para ver análise, oportunidades, validação, histórico e JSON original. |
| **Validação**         | Checklist manual com três estados, observações e evidências. Campos são salvos enquanto editados. Validar, descartar, enviar para revisão ou salvar o checklist registra uma data.                                   |
| **Pipeline**          | Arraste cartões para mudar a etapa. Use a tabela ou **Editar** para fazer a mesma mudança por teclado ou toque e para preencher valores, datas de contato e informações comerciais.                                  |
| **Contatos**          | Listas por etapa, prioridade e follow-up. **Preparar mensagem** abre a aba Contato da empresa. **Modelos rápidos** reúne os modelos editáveis para os outros canais.                                                 |
| **Metas financeiras** | Meta inicial de R$ 15.000 em 15 dias. Edite o período e o valor. Registre negócios e recebimentos no pipeline.                                                                                                       |
| **Relatórios**        | Exportação de subconjuntos em JSON, CSV UTF-8 ou Markdown compatível com Obsidian.                                                                                                                                   |
| **Fontes de dados**   | Arquivos encontrados, contagens, erros, conteúdo bruto e revisão de possíveis duplicidades.                                                                                                                          |
| **Configurações**     | Tema, menu, modo de demonstração, pesos do score e backup.                                                                                                                                                           |

`Ctrl+K` ou `⌘+K` abre a busca global. Em **Validação**, use `←` e `→` para navegar, `V` para validar, `D` para descartar ou `R` para marcar para revisão. Os atalhos de validação ficam inativos durante a edição de campos.

## Abordagem comercial por WhatsApp

1. Abra uma empresa e confirme os problemas observados na aba **Validação**, pelo checklist ou pela revisão de um problema específico.
2. Em **Contato**, escolha o problema e revise o modelo recomendado. A abordagem consultiva é usada quando falta confirmação específica. Você pode escolher outro modelo, editar livremente ou escrever do zero.
3. Salve ou copie o rascunho. A edição fica associada à empresa. Para usar o WhatsApp, informe um número válido ou confirme explicitamente o telefone existente.
4. Use **Abrir WhatsApp** e envie a mensagem pelo aplicativo. Depois, use **Confirmar contato realizado** para registrar o contato e, se quiser, a data do próximo follow-up.
5. No histórico, abra uma interação para revisar ou reutilizar a mensagem, acrescentar observações ou registrar uma resposta.

Rascunhos, números confirmados, validações e interações ficam no LocalStorage e seguem no backup do workspace. A geração dos modelos ocorre no navegador.

## Adicionar uma pesquisa

1. Crie um arquivo JSON UTF-8 em `src/data/prospects/` ou em qualquer subpasta.
2. Use uma empresa, uma lista de empresas ou um objeto com `metadata` e `empresas`.
3. Consulte o [schema e os aliases](docs/schema.md). O arquivo [example.json](src/data/prospects/example.json) reúne exemplos identificados como demonstração.
4. Abra **Fontes de dados** para revisar registros aceitos, possíveis duplicidades e erros de estrutura.

O `import.meta.glob` do Vite descobre os arquivos recursivamente durante o desenvolvimento e a compilação, sem lista manual. Em produção, novos arquivos exigem compilação e publicação do novo `dist/`. Corrija arquivos com sintaxe JSON inválida no projeto antes de compilar. Registros inválidos dentro de um JSON bem formado são rejeitados individualmente.

O workspace demonstra os módulos com exemplos fictícios quando não há pesquisas reais. A interface sinaliza essa condição. Para remover os exemplos da visualização, desmarque **Exibir exemplos** em Configurações. Para excluí-los da distribuição, remova `src/data/prospects/example.json` e recompile. Indicadores de pesquisas reais excluem os exemplos demonstrativos.

## Backup e restauração

Em **Configurações → Backup e restauração**, use **Exportar backup** para salvar o JSON versionado contendo validações, evidências, anotações, histórico, contatos, valores, metas, preferências e modelos. Para restaurar, selecione o arquivo e confirme a substituição dos dados locais. A aplicação valida a versão e a estrutura antes de aplicar a restauração.

Guarde o backup em um local seguro. O arquivo pode conter informações comerciais e observações. Preserve as pesquisas JSON originais junto do projeto. Os arquivos de pesquisa e o backup cumprem papéis diferentes e são necessários para recriar o workspace com os mesmos registros. Limpar o armazenamento do navegador pode remover alterações que ainda não foram exportadas.

## Regras e limitações

- A persistência é por origem, dispositivo e perfil de navegador. A versão atual funciona sem backend, sincronização, autenticação ou edição colaborativa.
- A aplicação trabalha com verificações manuais ou registradas nas pesquisas. Abrir um link de contato ou copiar um texto não dispara mensagens nem muda a etapa.
- Empresas, validação e pipeline têm estados separados. Uma oportunidade fechada pode ter valor fechado, valor recebido e proposta distintos. Valores não informados aparecem como traço.
- O score considera só critérios com evidência. A cobertura é a fração dos pesos com dados conhecidos. Abaixo de 35% de cobertura, o score é inconclusivo. A prioridade manual prevalece sobre a prioridade da pesquisa e a automática.
- A meta usa valores fechados no período. Negócios sem data de fechamento registrada entram no total. A projeção extrapola o ritmo histórico do período após pelo menos dois fechamentos com valor e três dias decorridos.
- O padrão de importação inclui as pesquisas no build. Quem tem acesso à aplicação pode acessar os dados incluídos no bundle. Use somente registros que possam ser distribuídos às pessoas com acesso.
- Possíveis duplicidades são listadas para revisão e podem ser marcadas como revisadas. A consolidação automática é conservadora. Para corrigir identidades na origem, ajuste as pesquisas mantendo os identificadores confiáveis.

## Arquitetura e verificações

React, TypeScript strict e Vite com Tailwind CSS, Lucide, React Router e Recharts. Zod valida pesquisas e backups, e Zustand persiste o workspace em LocalStorage. As rotas usam carregamento sob demanda.

- `src/services/prospect-loader.ts` descobre formatos, normaliza campos e identifica entidades e conflitos.
- `src/schemas/prospect.ts` define contratos de entrada normalizada e persistência.
- `src/services/business.ts` calcula score e metas.
- `src/services/export.ts` serializa registros e backups.
- `src/pages/` e `src/components/` implementam a navegação e as interfaces.
- `npm test` verifica aliases, ausências, URLs, duplicidades, score, metas, exportações e restauração.
