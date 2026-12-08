import { ExternalLink } from "lucide-react";
import type { Trip } from "../../../api/travel/model";
import {
  compareScenarios,
  costFields,
  formatCents,
  scenarioDates,
  scenarioTotals,
  type Scenario,
} from "../../lib/trip-budget";

const dateFmt = new Intl.DateTimeFormat("pt-BR", { timeZone: "UTC" });
const dateText = (value: string) => dateFmt.format(new Date(value));

const titles = ["Cenário A · Datas originais", "Cenário B · Alternativa"] as const;
export type Scenarios = [Scenario, Scenario];

export function ScenarioBudget({
  trip,
  nights,
  scenarios,
  onChange,
}: {
  trip: Trip;
  nights: number;
  scenarios: Scenarios;
  onChange: (index: 0 | 1, scenario: Scenario) => void;
}) {
  const today = new Date().toISOString().slice(0, 10);
  const dates = scenarioDates(scenarios[1].arrival, nights, today);
  const diff = dates ? compareScenarios(...scenarios) : undefined;
  return (
    <div className="scenario-budget">
      <div className="travel-insight">
        <div className="eyebrow">PLANEJAMENTO · VALORES MANUAIS</div>
        <h4>Compare o custo de duas viagens</h4>
        <p>
          Use os totais em reais para {trip.adults} {trip.adults === 1 ? "adulto" : "adultos"}, com
          taxas. Troque as datas ou compare com e sem carro. Use 0 quando não houver gasto; deixe em
          branco o que falta cotar.
        </p>
      </div>
      <div className="scenario-grid">
        {([0, 1] as const).map((index) => {
          const scenario = scenarios[index];
          const totals = scenarioTotals(scenario);
          const departure = index === 0 ? trip.departure : dates?.departure;
          return (
            <fieldset className="scenario-card" key={index}>
              <legend>{titles[index]}</legend>
              {index === 1 && (
                <label className="scenario-input">
                  Chegada alternativa
                  <input
                    type="date"
                    aria-label="Chegada alternativa"
                    min={today}
                    value={scenario.arrival}
                    aria-invalid={!dates}
                    onChange={(e) => {
                      const arrival = e.currentTarget.value;
                      onChange(index, {
                        ...scenario,
                        arrival,
                        costs: { stay: "", flight: "", transport: "" },
                      });
                    }}
                  />
                </label>
              )}
              <p className="scenario-dates">
                {departure
                  ? `${dateText(scenario.arrival)} – ${dateText(departure)} · ${nights} ${nights === 1 ? "noite" : "noites"}`
                  : "Escolha uma data a partir de hoje."}
              </p>
              <label className="scenario-input">
                Como vai se locomover?
                <select
                  value={scenario.transport}
                  onChange={(e) =>
                    onChange(index, {
                      ...scenario,
                      transport: e.currentTarget.value === "car" ? "car" : "no-car",
                      costs: { ...scenario.costs, transport: "" },
                    })
                  }
                >
                  <option value="no-car">Sem carro alugado</option>
                  <option value="car">Com carro alugado</option>
                </select>
              </label>
              {costFields.map(({ id, label }, i) => {
                const invalid =
                  !!scenario.costs[id].trim() && totals.entries[i].amount === undefined;
                const fieldLabel = `${id === "transport" && scenario.transport === "car" ? "Carro alugado e extras" : label} (R$)`;
                const errorId = `scenario-${index}-${id}-error`;
                return (
                  <label className="scenario-input" key={id}>
                    {fieldLabel}
                    <input
                      aria-label={fieldLabel}
                      aria-describedby={invalid ? errorId : undefined}
                      disabled={index === 1 && !dates}
                      inputMode="decimal"
                      placeholder="Ex.: 1.250,00"
                      value={scenario.costs[id]}
                      maxLength={24}
                      aria-invalid={invalid}
                      onChange={(e) =>
                        onChange(index, {
                          ...scenario,
                          costs: { ...scenario.costs, [id]: e.currentTarget.value },
                        })
                      }
                    />
                    {invalid && (
                      <small id={errorId} className="form-error">
                        Informe um valor válido em reais.
                      </small>
                    )}
                  </label>
                );
              })}
              <div className="scenario-totals" aria-live="polite">
                <span>{totals.missing.length ? "Subtotal do grupo" : "Total do grupo"}</span>
                <strong>{totals.entered ? formatCents(totals.subtotal) : "—"}</strong>
                {totals.entered > 0 && (
                  <span>{formatCents(totals.subtotal / trip.adults)} por pessoa</span>
                )}
                {totals.missing.length > 0 && (
                  <small>
                    Falta cotar: {totals.missing.map(({ label }) => label.toLowerCase()).join(", ")}
                    .
                  </small>
                )}
              </div>
            </fieldset>
          );
        })}
      </div>
      <div className="scenario-diff" aria-live="polite">
        <strong>
          {diff
            ? diff.delta === 0
              ? "Os dois cenários têm o mesmo total."
              : `Cenário B: ${formatCents(Math.abs(diff.delta))} ${diff.delta < 0 ? "a menos" : "a mais"} que o Cenário A.`
            : "Preencha os dois cenários para comparar os totais."}
        </strong>
        {diff && diff.changes.length > 0 && (
          <ul>
            {diff.changes.map(({ label, delta }) => (
              <li key={label}>
                {label}: {formatCents(Math.abs(delta))} {delta < 0 ? "a menos" : "a mais"} no B
              </li>
            ))}
          </ul>
        )}
      </div>
      <p className="source-note">
        O total soma apenas estas três categorias. Para carro, inclua taxas, proteção, combustível e
        pedágios previstos; não some a caução reembolsável. Alterar a chegada do cenário B limpa os
        valores dele; trocar o tipo de transporte limpa só o valor de transporte.
      </p>
      <div className="manual-links">
        <a
          href="https://www.google.com/travel/flights?hl=pt-BR&curr=BRL"
          target="_blank"
          rel="noreferrer"
        >
          Pesquisar voos fora do Rotas <ExternalLink size={14} />
        </a>
        <a href="https://www.booking.com/cars/index.pt-br.html" target="_blank" rel="noreferrer">
          Pesquisar carros fora do Rotas <ExternalLink size={14} />
        </a>
      </div>
    </div>
  );
}
