# Changelog

## Não lançado

Mudanças entram aqui até a próxima versão. Registre o efeito para quem usa o Rotas e vincule a Issue ou o PR quando existir.

- CI: teste móvel do fluxo sem chave, com provedores simulados. Cobre roteiro e comparação manual antes e depois de aplicar ou remover o teto ([#2](https://github.com/GuiNascimento77/rotas/issues/2)).

- Baixe o roteiro em Markdown com destino, datas e atrações por dia, sem precisar de conta ou fazer uma nova consulta ([#1](https://github.com/GuiNascimento77/rotas/issues/1)).

- Compare dois cenários de viagem com totais manuais de hospedagem, voos de ida e volta e transporte local, incluindo com e sem carro. Veja subtotais, custo por pessoa e diferenças e exporte o orçamento em Markdown.
- Consulte um guia climático de 1991–2020 para cinco cidades brasileiras, com fonte e método, sem chave de API.

## 0.1.0 — publicação inicial

Primeira versão reunida no repositório. Inclui funcionalidades desenvolvidas antes da publicação.

- Chat guiado por destino, datas e número de adultos, com orçamento de hospedagem opcional.
- Pesquisa de atrações sem chave via Nominatim e Overpass, com Wikipédia como alternativa, e roteiro de até quatro dias.
- Links externos e comparação manual de até três totais. Aplicar ou remover o teto não reinicia o roteiro.
- Cotação sob demanda via SerpApi, quando configurada. A amostra resume apenas opções com total informado.
- Modo de demonstração offline com valores explicitamente fictícios.
