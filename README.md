# Rotas — assistente de viagem

O Rotas pede destino, datas e número de adultos. O orçamento de hospedagem é opcional. A partir disso, mostra onde ficar, o que visitar e um roteiro inicial. A interface é em português, e os preços são exibidos em reais.

![Tela inicial do Rotas](docs/rotas-preview.png)
![Teto editável e comparação de hospedagem sem chave](docs/rotas-orcamento-opcional.png)

## Rodar localmente

Requer [Bun](https://bun.sh/) 1.3.14 ou mais recente.

```sh
bun install --frozen-lockfile
bun run dev
```

Abra **http://localhost:4200**. Sem chave, experimente **São Paulo, Brasil** ou outra cidade. O Rotas localiza a cidade com Nominatim, busca atrações no OpenStreetMap via Overpass e usa artigos georreferenciados da Wikipédia como alternativa se o Overpass não responder ou não encontrar resultados. A cobertura varia por destino; informe o país para reduzir ambiguidades.

Na aba **Hospedagem**, a Booking.com recebe cidade, datas e número de adultos pelo link de busca. Confirme os parâmetros e as taxas no site de destino. Depois, anote até três totais em reais no Rotas. Mesmo que você tenha escolhido **Ainda não sei quanto gastar** no chat, pode aplicar, alterar ou remover o teto ali mesmo, sem perder o roteiro ou os valores anotados. Nada disso é salvo quando a página é recarregada. A aba **Roteiro** distribui as atrações encontradas pelos primeiros dias. Quando houver atrações, clique em **Baixar roteiro em Markdown** para salvar um arquivo `.md` com destino, datas e atrações por dia, com links das fontes. O navegador gera o arquivo na hora, sem login, novas consultas ou envio do roteiro ao servidor.

Na aba **Orçamento**, compare dois cenários para o mesmo grupo e duração. O cenário B pode ter as mesmas datas (por exemplo, para comparar com e sem carro) ou outra chegada. Anote os totais de hospedagem, voos de ida e volta e transporte local em reais. Use `0` para uma categoria sem gasto e deixe em branco o que falta cotar. Com valores pendentes, o Rotas mostra apenas subtotal; só compara os dois quando ambos contêm as três categorias. O teto da aba Hospedagem continua separado. Os cenários ficam na página e podem ser baixados como Markdown, mesmo quando não há atrações, ou incluídos no download do roteiro. Não há consulta automática de voo ou carro nem reserva no Rotas.

Na aba **Melhor época**, e antes das datas quando houver cobertura, consulte médias de chuva e temperatura de 1991–2020, sem chave. A cobertura inicial inclui São Paulo, Rio de Janeiro, Florianópolis, Recife e Curitiba. O guia usa dados históricos de clima, não previsão ou estimativa de preços. Veja a [fonte e o método](docs/clima.md).

Para rodar offline com exemplos fixos de Lisboa, Rio de Janeiro e Buenos Aires, defina `ROTAS_MODE=demo` no `.env` da raiz e reinicie. Nesse modo, as faixas são fictícias.

A pesquisa aberta usa cache em memória por destino (até 12 horas), não faz autocomplete, processa uma consulta externa por vez e espaça requisições ao geocodificador em pelo menos 1,1 segundo, por processo. Os serviços públicos são destinados a uso moderado; antes de uma implantação de alto tráfego ou com múltiplas réplicas, use instâncias próprias acessíveis por `ROTAS_GEOCODER_URL` e `ROTAS_OVERPASS_URL` e reveja as [políticas do Nominatim](https://operations.osmfoundation.org/policies/nominatim/). Dados de localização e do mapa: [© colaboradores do OpenStreetMap](https://www.openstreetmap.org/copyright).

### Ativar preços online (opcional)

1. Crie uma conta na [SerpApi](https://serpapi.com/) e obtenha uma chave. Consulte a cota e os custos do seu plano.
2. Copie `.env.template` para `.env` na raiz, ou use o `.env` que já existir na sua instalação.
3. Defina `SERPAPI_API_KEY` no `.env` e reinicie `bun run dev`. Não envie `.env` ao GitHub.

Na aba **Hospedagem**, clique em **Consultar preços agora**. O servidor consulta o [Google Hotéis via SerpApi](https://serpapi.com/google-hotels-api) com as datas e o número de adultos. Para as opções exibidas com total informado, mostra o menor total, a mediana e o maior total, em reais. A amostra não representa todos os preços da cidade. Se a fonte só informar a diária, o Rotas não inventa um total nem usa a diária para comparar com o teto. Confirme valores, taxas e disponibilidade na fonte.

Cada nova cotação pode consumir **uma busca da cota**. Planejar a viagem e alterar o teto não fazem chamadas à SerpApi. Cotações bem-sucedidas são reutilizadas por 15 minutos; o limite global é de 10 novas consultas por minuto por processo. Antes de disponibilizar sua chave ao público, configure um limite de uso no provedor ou controle de acesso adicional. Sem chave, em caso de falha ou ao atingir o limite, o roteiro e a comparação manual continuam disponíveis.

## Como funciona no código

- **Interface:** React, Vite, TypeScript, Tailwind CSS e TanStack Query. O chat é guiado, sem modelo de linguagem, e mantém o estado apenas na página.
- **Servidor:** Bun + Hono + oRPC. `packages/web/src/api/routes/travel.ts` valida a chamada e escolhe o modo. `packages/web/src/api/travel/` contém os adaptadores, o catálogo de demonstração e o gerador de roteiro.
- **Escopo:** estadias de 1 a 30 noites e até 6 adultos. O roteiro sugere atrações para até quatro dias, sem otimizar deslocamentos. Não há cotação automática de voos ou carros, reservas, login ou banco de dados. Os pacotes mobile e desktop são parte do template e não são usados na demonstração.

## Verificações

```sh
bun test packages/web/src/api/travel/travel.test.ts packages/web/src/web/lib/trip-planning.test.ts
bun run lint
bun run build
bun run playwright install --with-deps --only-shell chromium
bun run test:e2e
```

O teste de navegador usa Node.js 20+ e Chromium com viewport móvel. Ele sobe uma instância do Rotas na porta do app (pare `bun run dev` antes), sem chave e com Nominatim e Overpass simulados localmente. Valida o fluxo sem orçamento, a comparação de dois totais, a aplicação e remoção do teto e o conteúdo do roteiro baixado sem nova consulta. Também cobre o comparador de cenários, o guia climático e as duas exportações em Markdown. Os testes rodam no [GitHub Actions](https://github.com/GuiNascimento77/rotas/actions/workflows/ci.yml).

Os testes da integração usam respostas simuladas e não consomem cota. Para testar a pesquisa aberta ao vivo, mantenha `SERPAPI_API_KEY` sem valor e faça uma busca com datas futuras. A chave só é necessária para testar a consulta automática de preços ao vivo.

## Acompanhar o projeto

- [Arquitetura e decisões técnicas](docs/arquitetura.md)
- [Roadmap e critérios de aceite](docs/roadmap.md)
- [Histórico de mudanças](CHANGELOG.md)
- [Como contribuir](CONTRIBUTING.md)
