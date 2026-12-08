import { expect, test } from "bun:test";
import { climateHighlights, findClimate } from "./climate";
import {
  compareScenarios,
  emptyScenario,
  parseBRL,
  scenarioDates,
  scenarioTotals,
} from "./trip-budget";

test("distingue zero deliberado, pendência e valores inválidos", () => {
  const scenario = emptyScenario("2030-01-01", "no-car");
  scenario.costs = { stay: "R$ 1.500,25", flight: "", transport: "0" };
  expect(scenarioTotals(scenario)).toMatchObject({
    subtotal: 150025,
    entered: 2,
    missing: [{ id: "flight" }],
  });
  expect(parseBRL("0")).toBeUndefined();
  expect(parseBRL("0", 0)).toBe(0);
  expect(parseBRL("1.200,25", 0)).toBe(1200.25);
  expect(parseBRL("1,234.56", 0)).toBeUndefined();
  expect(parseBRL("-120", 0)).toBeUndefined();
  expect(parseBRL("10000001", 0)).toBeUndefined();
});

test("compara apenas totais completos e calcula diferenças em centavos", () => {
  const a = emptyScenario("2030-01-01", "no-car");
  const b = emptyScenario("2030-01-02", "car");
  a.costs = { stay: "1,11", flight: "2,22", transport: "0" };
  b.costs = { stay: "1,10", flight: "", transport: "0" };
  expect(compareScenarios(a, b)).toBeUndefined();
  b.costs.flight = "2,22";
  expect(compareScenarios(a, b)).toEqual({
    delta: -1,
    changes: [{ label: "Hospedagem", delta: -1 }],
  });
});

test("preserva noites ao cruzar mês ou ano e rejeita datas impossíveis", () => {
  const today = "2030-01-01";
  expect(scenarioDates("2030-12-30", 3, today)?.departure).toBe("2031-01-02");
  expect(scenarioDates("2032-02-28", 2, today)?.departure).toBe("2032-03-01");
  expect(scenarioDates("2030-02-30", 2, today)).toBeUndefined();
  expect(scenarioDates("2029-12-31", 2, today)).toBeUndefined();
});

test("usa normais do destino certo e recomenda por dois critérios explícitos", () => {
  const sp = findClimate("Sao Paulo - SP");
  expect(sp?.months).toHaveLength(12);
  expect(findClimate("São Paulo, Região Imediata de São Paulo, São Paulo, Brasil")).toBe(sp);
  expect(findClimate("São Paulo, Portugal")).toBeUndefined();
  expect(findClimate("São Paulo, Rio Grande do Norte, Brasil")).toBeUndefined();
  expect(findClimate("São Paulo do Potengi, Brasil")).toBeUndefined();
  const { driest, mildest } = climateHighlights(sp!.months);
  expect(driest[0]).toMatchObject({ index: 7, rain: 36 });
  expect(mildest[0]).toMatchObject({ index: 2, temperature: 22.3 });
});
