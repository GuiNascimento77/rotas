# Guia climático: fonte e método

A cobertura inicial é São Paulo (SP), Rio de Janeiro (RJ), Florianópolis (SC), Recife (PE) e Curitiba (PR). Não se usam dados de outra cidade como substitutos. O catálogo é estático: consultar o guia no Rotas não faz chamadas a nenhum provedor de clima.

- **Origem:** reanálise ERA5 do [Copernicus Climate Change Service](https://www.ecmwf.int/en/forecasts/dataset/ecmwf-reanalysis-v5), via [Open-Meteo Historical Weather API](https://open-meteo.com/en/docs/historical-weather-api). Dados distribuídos pelo Open-Meteo com [atribuição CC BY 4.0](https://open-meteo.com/en/licence); foram agregados e arredondados pelo Rotas.
- **Período:** 1 de janeiro de 1991 a 31 de dezembro de 2020, no fuso local de cada cidade. O gerador usa a célula terrestre do modelo para os pontos listados no script, não estações meteorológicas. A resolução de cerca de 25 km pode não representar microclimas, altitude ou litoral com precisão.
- **Chuva:** soma das precipitações diárias para cada mês de cada ano, depois média dos 30 totais, arredondada em mm. Não é a quantidade de dias de chuva.
- **Temperatura:** média das temperaturas médias diárias para cada mês de cada ano, depois média dos 30 meses correspondentes, arredondada a 0,1 °C. O guia mostra os três meses de menor volume de chuva e os três cuja temperatura média é mais próxima de 22 °C (desempate pela menor chuva, depois ordem do calendário). 22 °C é uma referência de leitura, não uma temperatura ideal universal.
- **Limites:** não é previsão do tempo, recomendação de datas exatas, nem dado de preço ou lotação.

Para refazer o catálogo a partir dos dados brutos, execute `python3 tools/update-climate.py` na raiz (ou passe o caminho de uma resposta JSON salva). O script valida a série diária, unidades e células. Antes de usar o endpoint online, verifique seus termos: o acesso gratuito é para uso não comercial.
