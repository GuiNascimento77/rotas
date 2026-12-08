import { climateNormals } from "./climate-normals";

const normalize = (value: string) =>
  value
    .trim()
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/\s+/g, " ");
const states: Record<string, string> = {
  sp: "sao paulo",
  rj: "rio de janeiro",
  sc: "santa catarina",
  pe: "pernambuco",
  pr: "parana",
};
export const monthNames = Array.from({ length: 12 }, (_, month) =>
  new Intl.DateTimeFormat("pt-BR", { month: "long", timeZone: "UTC" }).format(
    new Date(Date.UTC(2020, month)),
  ),
);
export const climateCoverage = climateNormals
  .map(({ city, state }) => `${city} (${state})`)
  .join(", ");

export function findClimate(destination: string) {
  const [name, ...qualifiers] = normalize(destination)
    .replace(/\s+-\s+/g, ",")
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean);
  const record = climateNormals.find(({ city }) => normalize(city) === name);
  if (!record) return;
  const state = normalize(record.state);
  const country = qualifiers.at(-1);
  if (qualifiers.length && !["brasil", "brazil", state, states[state]].includes(country)) return;
  if (
    qualifiers.length === 2 &&
    ["brasil", "brazil"].includes(country) &&
    ![state, states[state]].includes(qualifiers[0])
  )
    return;
  if (
    qualifiers.length > 2 &&
    (!["brasil", "brazil"].includes(country) || qualifiers.at(-2) !== states[state])
  )
    return;
  return record;
}

export function climateHighlights(months: readonly (readonly [number, number])[]) {
  const rows = months.map(([rain, temperature], index) => ({ index, rain, temperature }));
  const driest = [...rows].sort((a, b) => a.rain - b.rain).slice(0, 3);
  const mildest = [...rows]
    .sort(
      (a, b) =>
        Math.round(Math.abs(a.temperature - 22) * 10) -
          Math.round(Math.abs(b.temperature - 22) * 10) || a.rain - b.rain,
    )
    .slice(0, 3);
  return { rows, driest, mildest };
}
