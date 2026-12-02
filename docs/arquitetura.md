# Arquitetura do Rotas

```mermaid
flowchart LR
  UI[React: chat e resultados] --> RPC[oRPC / Hono]
  RPC -->|travel.plan| PLAN[Planejamento]
  PLAN --> DEMO[Catálogo offline]
  PLAN --> MAP[Nominatim e Overpass]
  MAP -->|fallback de atrações| WIKI[Wikipédia]
  RPC -->|travel.quote: só ao clicar| HOTEL[SerpApi / Google Hotéis]
```

| Procedimento | Responsabilidade |
| --- | --- |
| `travel.status` | Informa o modo e se a cotação está configurada, sem expor a chave. |
| `travel.plan` | Valida a viagem, busca atrações ou abre o catálogo offline e monta o roteiro. Não consome a cota da SerpApi. |
| `travel.quote` | Valida cidade, datas e adultos e consulta hotéis se a chave estiver configurada. Não usa o teto como parâmetro. |

## Decisões

- **O fluxo principal não depende de cotação.** A pessoa consegue montar o roteiro e usar a comparação manual mesmo sem chave ou com o provedor indisponível.
- **O teto é local.** Alterar o teto recalcula a indicação de orçamento sem uma nova chamada ao servidor. Recarregar a página apaga o roteiro e os valores da interface; não há conta nem banco de dados no fluxo de viagem.
- **Preço parcial não vira total.** Diárias ficam rotuladas como diárias. Só totais informados participam da classificação por orçamento e das estatísticas da amostra.
- **Cache em memória, por processo.** Os limites atuais ajudam no uso moderado, mas não constituem uma cota compartilhada entre réplicas. Consulte o README antes de ativar SerpApi em uma implantação pública.
- **O frontend não é a aplicação inteira.** O navegador depende do servidor Bun/Hono para `/api`; publicar somente os arquivos estáticos não publica a API.
