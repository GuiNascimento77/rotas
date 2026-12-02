import { maps, type Quote, type Stay, type StayDates } from "./model";

function safeUrl(value: unknown): string | undefined {
  if (typeof value !== "string") return;
  try {
    const url = new URL(value);
    if (url.protocol === "https:" && !url.username && !url.password) return url.href;
  } catch {
    /* Provider supplied a malformed link. */
  }
}

function actualPrice(value: unknown) {
  return typeof value === "number" && Number.isFinite(value) && value > 0 ? value : undefined;
}

export type HotelPayload = {
  search_metadata?: { google_hotels_url?: string };
  properties?: {
    name?: string;
    overall_rating?: number;
    link?: string;
    rate_per_night?: { extracted_lowest?: number };
    total_rate?: { extracted_lowest?: number };
  }[];
};

export function parseHotels(data: HotelPayload, trip: StayDates): Stay[] {
  if (!Array.isArray(data.properties)) return [];
  const source =
    safeUrl(data.search_metadata?.google_hotels_url) ??
    `https://www.google.com/travel/search?${new URLSearchParams({ q: `Hotéis em ${trip.destination}`, hl: "pt-BR", curr: "BRL" })}`;
  return data.properties
    .flatMap((hotel): Stay[] => {
      if (typeof hotel?.name !== "string" || !hotel.name.trim()) return [];
      const total = actualPrice(hotel.total_rate?.extracted_lowest);
      const nightly = actualPrice(hotel.rate_per_night?.extracted_lowest);
      return [
        {
          name: hotel.name,
          description:
            typeof hotel.overall_rating === "number"
              ? `Nota no Google: ${hotel.overall_rating.toLocaleString("pt-BR")}/5`
              : "Hospedagem encontrada no Google Hotéis",
          total,
          nightly,
          source: total || nightly ? source : undefined,
          url: safeUrl(hotel.link) ?? maps(`${hotel.name}, ${trip.destination}`),
        },
      ];
    })
    .sort(
      (a, b) =>
        Number(a.total === undefined) - Number(b.total === undefined) ||
        (a.total ?? a.nightly ?? Infinity) - (b.total ?? b.nightly ?? Infinity),
    )
    .slice(0, 6);
}

async function search<T>(key: string, params: Record<string, string>): Promise<T> {
  const url = new URL("https://serpapi.com/search.json");
  url.search = new URLSearchParams({ ...params, api_key: key }).toString();
  const res = await fetch(url, { signal: AbortSignal.timeout(9000), redirect: "error" });
  if (!res.ok) throw new Error("O provedor não respondeu com sucesso.");
  const body = (await res.json()) as T & { error?: string; search_metadata?: { status?: string } };
  if (!body || body.error || body.search_metadata?.status === "Error")
    throw new Error("Pesquisa indisponível.");
  return body;
}

export async function quoteHotels(trip: StayDates, key: string): Promise<Quote> {
  try {
    const hotels = await search<HotelPayload>(key, {
      engine: "google_hotels",
      q: trip.destination,
      check_in_date: trip.arrival,
      check_out_date: trip.departure,
      adults: String(trip.adults),
      currency: "BRL",
      hl: "pt",
      gl: "br",
    });
    return { status: "ok", checkedAt: new Date().toISOString(), stays: parseHotels(hotels, trip) };
  } catch {
    return { status: "unavailable" };
  }
}
