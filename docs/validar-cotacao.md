# Validar a cotação de hospedagem

Este roteiro acompanha a [issue #3](https://github.com/GuiNascimento77/rotas/issues/3). Testes com respostas simuladas não confirmam o comportamento do provedor ao vivo.

## Consulta real

1. Use uma instância local. Confira a cota antes de configurar `SERPAPI_API_KEY` no `.env` da raiz, conforme o [README](../README.md#ativar-preços-online-opcional). Não use o modo demo para validar preços reais.
2. Escolha um destino coberto, duas ou mais noites em datas futuras e dois adultos. Deixe o teto em branco na primeira consulta e clique uma vez em **Consultar preços agora**. Cada nova consulta pode consumir uma busca da cota.
3. Confira as datas e a quantidade de adultos enviadas pelo navegador ao Rotas e confirme que os valores exibidos estão em BRL. Compare o total e a diária de uma opção com as informações da fonte para o mesmo período e grupo, quando disponíveis. Se não conseguir confirmar algum parâmetro na fonte, marque-o como não verificado.
4. Confira que mínimo, mediana e máximo só usam totais de estadia. Uma diária isolada deve continuar identificada como diária, fora das estatísticas e da comparação com o teto. Se a resposta real não trouxer esse caso, marque-o como não observado e deixe a verificação simulada registrada separadamente.

## Fluxo sem cotação

Reinicie sem a chave e verifique que ainda dá para abrir o roteiro, inserir dois totais manualmente e aplicar ou remover o teto sem perder os valores anotados. O teste de navegador com provedores simulados é uma segunda verificação desse fluxo, sem consumir cota.

## Como registrar

Na issue, anote data do teste, destino, datas da estadia, adultos, moeda, quantidade de opções com total e só com diária, e o que passou ou ficou inconclusivo. Não publique chaves, URLs completas de requisição ao provedor, logs brutos, HARs ou dados pessoais. Mantenha a issue aberta enquanto faltar evidência da consulta real.
