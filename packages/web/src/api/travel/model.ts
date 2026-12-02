export const dayMs = 86_400_000;
export type StayDates = {
  destination: string;
  arrival: string;
  departure: string;
  adults: number;
};
export type Trip = StayDates & {
  budget?: number;
};

export function nightsBetween(start: string, end: string) {
  return (Date.parse(end) - Date.parse(start)) / dayMs;
}

export type Stay = {
  name: string;
  description: string;
  url: string;
  nightly?: number;
  total?: number;
  range?: [number, number];
  source?: string;
};
export type Quote =
  | { status: "ok"; checkedAt: string; stays: Stay[] }
  | { status: "disabled" | "busy" | "unavailable" };

export function quoteSummary(stays: Stay[]) {
  const totals = stays
    .flatMap(({ total }) => (total === undefined ? [] : [total]))
    .sort((a, b) => a - b);
  if (!totals.length) return undefined;
  const mid = Math.floor(totals.length / 2);
  return {
    count: totals.length,
    minimum: totals[0],
    maximum: totals[totals.length - 1],
    median: totals.length % 2 ? totals[mid] : (totals[mid - 1] + totals[mid]) / 2,
  };
}

export type Place = { name: string; description: string; url: string };
export type Result = {
  mode: "open" | "demo";
  trip: Trip;
  nights: number;
  stays: Stay[];
  places: Place[];
  itinerary: { title: string; places: Place[] }[];
  notices: string[];
  placeSource?: "osm" | "wikipedia";
  resolvedLocation?: string;
};

export function maps(query: string) {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}

export function assemble(
  trip: Trip,
  data: Pick<Result, "mode" | "stays" | "places" | "notices">,
): Result {
  const nights = nightsBetween(trip.arrival, trip.departure);
  const count = Math.min(nights, data.places.length, 4);
  const itinerary = Array.from({ length: count }, (_, i) => ({
    title: i === 0 ? "Primeiros passos" : `Explore mais de ${trip.destination.split(",")[0]}`,
    places: data.places.slice(
      Math.ceil((i * data.places.length) / count),
      Math.ceil(((i + 1) * data.places.length) / count),
    ),
  })).filter((day) => day.places.length);
  return { ...data, trip, nights, itinerary };
}
