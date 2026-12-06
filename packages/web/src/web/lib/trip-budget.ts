import { dayMs } from "../../api/travel/model";

export function parseBRL(value: string, minimum = 1) {
  const clean = value
    .trim()
    .replace(/^R\$\s*/i, "")
    .replace(/\s/g, "");
  if (!/^\d+(?:[,.]\d{1,2})?$/.test(clean) && !/^\d{1,3}(?:\.\d{3})+(?:,\d{1,2})?$/.test(clean))
    return undefined;
  const number = Number(
    clean.includes(",") || /^\d{1,3}(\.\d{3})+$/.test(clean)
      ? clean.replace(/\./g, "").replace(",", ".")
      : clean,
  );
  return number >= minimum && number <= 10_000_000 ? number : undefined;
}

export const money = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
export const costFields = [
  { id: "stay", label: "Hospedagem" },
  { id: "flight", label: "Voos de ida e volta" },
  { id: "transport", label: "Transporte local" },
] as const;

export type CostId = (typeof costFields)[number]["id"];
export type Scenario = {
  arrival: string;
  transport: "car" | "no-car";
  costs: Record<CostId, string>;
};

export function emptyScenario(arrival: string, transport: Scenario["transport"]): Scenario {
  return { arrival, transport, costs: { stay: "", flight: "", transport: "" } };
}

export function scenarioDates(arrival: string, nights: number, today: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(arrival) || arrival < today) return;
  const time = Date.parse(arrival);
  if (!Number.isFinite(time) || new Date(time).toISOString().slice(0, 10) !== arrival) return;
  const departure = new Date(time + nights * dayMs).toISOString();
  if (departure.startsWith("+")) return;
  return { arrival, departure: departure.slice(0, 10) };
}

export function scenarioTotals(scenario: Scenario) {
  const entries = costFields.map(({ id, label }) => {
    const amount = parseBRL(scenario.costs[id], 0);
    return { id, label, amount: amount === undefined ? undefined : Math.round(amount * 100) };
  });
  const missing = entries.filter(({ amount }) => amount === undefined);
  return {
    entries,
    missing,
    entered: entries.length - missing.length,
    subtotal: entries.reduce((sum, { amount }) => sum + (amount ?? 0), 0),
  };
}

export function compareScenarios(a: Scenario, b: Scenario) {
  const left = scenarioTotals(a);
  const right = scenarioTotals(b);
  if (left.missing.length || right.missing.length) return;
  return {
    delta: right.subtotal - left.subtotal,
    changes: left.entries
      .map(({ label, amount }, index) => ({
        label,
        delta: (right.entries[index]?.amount ?? 0) - (amount ?? 0),
      }))
      .filter(({ delta }) => delta !== 0),
  };
}

export const formatCents = (cents: number) => money.format(cents / 100);
