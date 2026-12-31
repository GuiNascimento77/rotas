# Roadmap

Ordem sugerida, não um calendário de entregas. Use uma Issue por melhoria e registre decisões de escopo nela.

| Prioridade | Entrega | Pronto quando |
| --- | --- | --- |
| P1 | [Validar uma cotação com dados reais (#3)](https://github.com/GuiNascimento77/rotas/issues/3) | Uma consulta confirma datas, adultos, BRL e distingue totais de diárias. Use o [roteiro de validação](validar-cotacao.md) e não publique credenciais. |
| Concluído | [Cobrir o fluxo sem chave com teste de navegador (#2)](https://github.com/GuiNascimento77/rotas/issues/2) | Um teste móvel, com provedores simulados, pula o orçamento, anota dois totais, aplica e remove o teto e confirma que roteiro e anotações continuam disponíveis. |
| Concluído | [Exportar roteiro (#1)](https://github.com/GuiNascimento77/rotas/issues/1) | A pessoa pode baixar um Markdown com destino, datas, atrações por dia e links das fontes, sem conta. |
| Concluído | [Comparar cenários manuais e consultar clima histórico (#6)](https://github.com/GuiNascimento77/rotas/pull/6) | Mostra totais e pendências por grupo e por pessoa; compara datas com a mesma duração e com/sem carro; exporta Markdown; clima de cinco destinos com fonte e método. |
| Próximo | Validar voos de ida e volta em BRL | Com chave fora do Git, confirmar cobertura de rotas brasileiras, moeda, escopo do valor (por pessoa ou grupo), bagagem e custo da busca. Comparar poucas janelas fixas só após validar também hospedagem. |
| Depois | Avaliar parceria para cotar carro | Validar acesso e termos, disponibilidade no Brasil e parcelas do total por locação sem oferecer reserva no Rotas. |
| Depois | Pesquisar referência histórica de custo | Avaliar a cobertura e granularidade dos dados da ANAC; não usar média histórica como oferta nem inferir “melhor data para comprar” sem dados adequados. |
| P2 | Avaliar mapa interativo | Um protótipo exibe apenas atrações com coordenadas confiáveis e mantém a lista utilizável sem o mapa. |

**Fora do escopo imediato:** reservas, alertas de preço e calendário de preços diários.
