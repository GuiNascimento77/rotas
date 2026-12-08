import type { Result } from "../../../api/travel/model";
import {
  compareScenarios,
  formatCents,
  scenarioDates,
  scenarioTotals,
  type Scenario,
} from "../../lib/trip-budget";

function markdownText(text: string) {
  return text
    .replace(/\s+/g, " ")
    .trim()
    .replace(/[\\`*_{}[\]()#+\-.!|~]/g, "\\$&")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function attraction(name: string, source: string) {
  const text = markdownText(name);
  try {
    const url = new URL(source);
    if (url.protocol === "https:" || url.protocol === "http:") {
      return `[${text}](<${url.href}>)`;
    }
  } catch {
    // Keep the attraction even if the source URL is missing or invalid.
  }
  return text;
}

export function itineraryDownload(
  { trip, itinerary, mode, nights }: Result,
  scenarios?: [Scenario, Scenario],
  budgetOnly = false,
) {
  const lines = [
    `# ${budgetOnly ? "Orçamento" : "Roteiro"}: ${markdownText(trip.destination)}`,
    "",
    `- Chegada: ${trip.arrival}`,
    `- Saída: ${trip.departure}`,
    ...(mode === "demo" ? ["- Roteiro de demonstração"] : []),
    "",
  ];

  if (!budgetOnly)
    itinerary.forEach((day, i) => {
      lines.push(`## Dia ${i + 1} — ${markdownText(day.title)}`, "");
      for (const place of day.places) lines.push(`- ${attraction(place.name, place.url)}`);
      lines.push("");
    });
  if (scenarios?.some((scenario) => scenarioTotals(scenario).entered > 0)) {
    const alternate = scenarioDates(
      scenarios[1].arrival,
      nights,
      new Date().toISOString().slice(0, 10),
    );
    lines.push(
      "## Cenários de orçamento",
      "",
      `Valores anotados em reais para ${trip.adults} adulto(s). Inclui apenas hospedagem, voos e transporte local.`,
      "",
    );
    scenarios.forEach((scenario, index) => {
      const totals = scenarioTotals(scenario);
      const dates = index === 0 ? trip : alternate;
      lines.push(
        `### Cenário ${index === 0 ? "A" : "B"} — ${scenario.transport === "car" ? "Com carro alugado" : "Sem carro alugado"}`,
        "",
      );
      lines.push(
        dates
          ? `- Período: ${dates.arrival} a ${dates.departure}`
          : "- Período: data alternativa não definida",
      );
      for (const { label, amount } of totals.entries) {
        lines.push(`- ${label}: ${amount === undefined ? "pendente" : formatCents(amount)}`);
      }
      if (totals.entered)
        lines.push(
          `- ${totals.missing.length ? "Subtotal" : "Total"} do grupo: ${formatCents(totals.subtotal)} (${formatCents(totals.subtotal / trip.adults)} por pessoa)`,
        );
      lines.push("");
    });
    const comparison = alternate ? compareScenarios(...scenarios) : undefined;
    if (comparison)
      lines.push(
        comparison.delta === 0
          ? "Os dois cenários têm o mesmo total."
          : `Cenário B: ${formatCents(Math.abs(comparison.delta))} ${comparison.delta < 0 ? "a menos" : "a mais"} que o Cenário A.`,
        "",
      );
  }
  if (mode === "open" && !budgetOnly) {
    lines.push(
      "Localização: [© colaboradores do OpenStreetMap](https://www.openstreetmap.org/copyright)",
      "",
    );
  }

  return {
    href: `data:text/markdown;charset=utf-8,${encodeURIComponent(lines.join("\n"))}`,
    download: `${budgetOnly ? "orcamento" : "roteiro"}-${trip.arrival}.md`,
  };
}
