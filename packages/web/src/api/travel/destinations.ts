const catalog = [
  { city: "Lisboa", aliases: ["lisboa", "lisbon"] },
  { city: "Rio de Janeiro", aliases: ["rio de janeiro", "rio"] },
  { city: "Buenos Aires", aliases: ["buenos aires"] },
] as const;

export function demoDestinations() {
  return catalog.map(({ city }) => city);
}

export function resolveDemoCity(input: string) {
  const city = input
    .split(",", 1)[0]
    .trim()
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .replace(/\s+/g, " ")
    .toLowerCase();
  return catalog.find(({ aliases }) => aliases.some((alias) => alias === city))?.city;
}

export function destinationList(cities: readonly string[]) {
  return new Intl.ListFormat("pt-BR", { type: "disjunction" }).format(cities);
}
