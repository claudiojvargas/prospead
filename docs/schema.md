# Schema de pesquisas

Os formatos aceitos são um objeto de empresa, um array de empresas ou um objeto com `metadata` e `empresas`. Todos os campos são opcionais desde que pelo menos uma identificação válida esteja presente: nome, razão social, CNPJ normalizado de 14 dígitos, identificador original ou URL de site.

```json
{
  "metadata": {
    "cidade": "Gravataí",
    "estado": "RS",
    "data_pesquisa": "2026-12-02",
    "fonte": "Exemplo de pesquisa",
    "demonstracao": true
  },
  "empresas": [
    {
      "id": "exemplo-website-001",
      "nome": "Empresa Exemplo",
      "segmento": "Comércio",
      "situacao_empresa": "nao_verificada",
      "site": "https://example.com/",
      "status_site": "indisponivel",
      "problemas": [
        {
          "tipo": "site_indisponivel",
          "descricao": "O endereço não respondeu durante a verificação manual.",
          "gravidade": "alta",
          "evidencia": null,
          "fonte": null,
          "data_verificacao": "2026-12-02"
        }
      ],
      "oportunidades": [
        {
          "servico": "Reconstrução de website",
          "descricao": "Publicar um site institucional.",
          "valor_minimo": 2500,
          "valor_maximo": 4500,
          "complexidade": "média"
        }
      ],
      "analise_tecnica": {
        "status_http": null,
        "responsivo": null,
        "tecnologias": []
      },
      "comercial": {
        "ticket_estimado": null,
        "prioridade": "alta"
      },
      "fontes": [],
      "observacoes": null
    }
  ]
}
```

| Grupo           | Campos principais                                                                                                                                                           | Alguns aliases                                                                                     |
| --------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| Identidade      | `id`, `nome`, `razao_social`, `cnpj`, `segmento`                                                                                                                            | `external_id`, `empresa`, `nome_empresa`, `name`, `nome_fantasia`, `industry`                      |
| Localização     | `cidade`, `estado`, `endereco`                                                                                                                                              | `municipio`, `city`, `uf`, `address`                                                               |
| Presença        | `site`, `status_site`, `situacao_empresa`, `google_maps`                                                                                                                    | `website`, `url`, `dominio`, `website_status`, `company_status`, `maps`                            |
| Contato         | `telefone`, `whatsapp`, `email`, `instagram`, `facebook`, `linkedin`                                                                                                        | `phone`, `contato`, `whats_app`, `e_mail`                                                          |
| Pesquisa        | `problemas`, `oportunidades`, `fontes`, `observacoes`, `data_pesquisa`                                                                                                      | `falhas`, `issues`, `services`, `solucoes`, `sources`, `notes`, `research_date`                    |
| Análise técnica | `status_http`, `tempo_resposta_ms`, `quantidade_requisicoes`, `peso_pagina_kb`, `performance`, `seo`, `acessibilidade`, `boas_praticas`, `responsivo`, `ssl`, `tecnologias` | `technical`, `technologies`                                                                        |
| Comercial       | `prioridade`, `probabilidade_fechamento`, `ticket_estimado`, `urgencia`, `facilidade`, `responsavel_empresa`, `abordagem_sugerida`                                          | `commercial`, `priority`, `probability`, `ticket`, `urgency`, `ease`, `contact_person`, `approach` |

Use datas ISO `AAAA-MM-DD` e valores em reais. Prefira números JSON para valores e percentuais de 0 a 100. Problemas aceitam texto ou objetos com tipo, descrição, gravidade, evidência, fonte e data. Oportunidades aceitam texto ou objetos contendo serviço, descrição, problema associado, valores e complexidade. As categorias e os pesos iniciais ficam em `src/config/catalog.ts`.

Use um `id` estável e exclusivo por empresa quando disponível. O carregador combina CNPJ, identificador, domínio compatível e nome exato normalizado com cidade. Conflitos fortes e domínios compartilhados podem ser sinalizados para revisão. A aplicação conserva os originais, as fontes e as evidências e registra conflitos de campos escalares. Campos desconhecidos do registro ficam em `extraData`; os originais conservam também conteúdo aninhado. Para mudar dados da pesquisa, edite o JSON. Para informações manuais, use o workspace.

## Score

Um critério conhecido vale de 0 a 100 antes da ponderação. A gravidade usa o problema mais grave. Urgência e facilidade vêm de percentuais informados. O valor estimado vai de 0 a 100, chegando ao limite com R$ 10 mil. Contato e atividade consideram confirmação manual ou evidência disponível. Informações ausentes não entram na média. A cobertura usa o peso total dos critérios conhecidos dividido pelo peso total configurado. Com ao menos 35% de cobertura, o score é a média ponderada dos critérios conhecidos, arredondada. Faixas: crítica (80–100), alta (60–79), média (40–59) e baixa (0–39).

## Persistência e exportações

A chave do LocalStorage é `prospead-workspace`. Ao abrir a aplicação com dados da versão anterior, o prospead recorre à chave antiga `prospecthub-workspace` quando ainda não existe uma cópia na chave nova. A versão atual do estado persistido e do contrato do backup é 1. Backups usam `{ "version": 1, "data": ... }`. A camada persistida vincula dados manuais ao identificador da empresa. As exportações de relatórios incluem campos comerciais, fontes e indicadores. A exportação JSON inclui complementos e originais; restaure dados locais exclusivamente pelo arquivo de backup.

Rascunhos, confirmações de WhatsApp, validações por problema e histórico de interações ficam no complemento persistido pelo ID canônico da empresa. Esses campos são opcionais no backup v1 e independem do schema das pesquisas.
