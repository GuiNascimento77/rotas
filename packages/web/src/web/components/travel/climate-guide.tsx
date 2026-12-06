import { CloudRain, ExternalLink, Thermometer } from "lucide-react";
import { climateCoverage, climateHighlights, findClimate, monthNames } from "../../lib/climate";

const temp = new Intl.NumberFormat("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });

export function ClimateGuide({ destination, arrival }: { destination: string; arrival?: string }) {
  const record = findClimate(destination);
  if (!record) {
    return (
      <div className="travel-insight">
        <h4>Guia climático ainda indisponível para este destino</h4>
        <p>Cobertura inicial no Brasil: {climateCoverage}.</p>
      </div>
    );
  }
  const { rows, driest, mildest } = climateHighlights(record.months);
  const travelMonth = arrival ? Number(arrival.slice(5, 7)) - 1 : -1;
  return (
    <div className="climate-guide">
      <div className="travel-insight">
        <div className="eyebrow">CLIMA HISTÓRICO · 1991–2020</div>
        <h4>
          Quando ir a {record.city} ({record.state})?
        </h4>
        <p>
          Compare os meses pelo clima. Estes dados não são previsão do tempo nem indicam preços.
        </p>
      </div>
      <div className="scenario-grid">
        <div className="climate-pick">
          <strong>
            <CloudRain size={17} aria-hidden="true" /> Menor volume de chuva
          </strong>
          <ul>
            {driest.map(({ index, rain }) => (
              <li key={index}>
                {monthNames[index]} <span>{rain} mm</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="climate-pick">
          <strong>
            <Thermometer size={17} aria-hidden="true" /> Temperatura mais perto de 22 °C
          </strong>
          <ul>
            {mildest.map(({ index, temperature }) => (
              <li key={index}>
                {monthNames[index]} <span>{temp.format(temperature)} °C</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <details className="climate-details">
        <summary>Ver os 12 meses</summary>
        <table>
          <caption className="sr-only">Chuva mensal e temperatura média em {record.city}</caption>
          <thead>
            <tr>
              <th scope="col">Mês</th>
              <th scope="col">Chuva</th>
              <th scope="col">Temperatura</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(({ index, rain, temperature }) => (
              <tr key={index} className={index === travelMonth ? "climate-selected" : undefined}>
                <th scope="row">
                  {monthNames[index]}
                  {index === travelMonth && <small> · Chegada</small>}
                </th>
                <td>{rain} mm</td>
                <td>{temp.format(temperature)} °C</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
      <p className="source-note">
        Fonte:{" "}
        <a
          className="retry"
          href="https://open-meteo.com/en/docs/historical-weather-api"
          target="_blank"
          rel="noreferrer"
        >
          Open-Meteo / ERA5 <ExternalLink size={12} className="inline" />
        </a>
        . Médias regionais de uma grade de cerca de 25 km; podem diferir das medições locais.
      </p>
    </div>
  );
}
