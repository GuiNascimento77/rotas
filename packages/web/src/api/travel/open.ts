import { assemble, type Place, type Trip } from "./model";

const userAgent = "RotasTravelPlanner/1.2 (pesquisa interativa de viagens)";
const cache = new Map<string, { until: number; value: Promise<Discovery> }>();
let lastRequest = 0;
let busy = false;
type Discovery = {
  places: Place[];
  source?: "osm" | "wikipedia";
  location?: string;
  notice?: string;
  transient?: boolean;
};
type Coordinates = { lat: number; lon: number; name: string };

async function json<T>(url: URL, timeout: number): Promise<T> {
  const response = await fetch(url, {
    headers: { "User-Agent": userAgent, Accept: "application/json" },
    signal: AbortSignal.timeout(timeout),
    redirect: "error",
  });
  if (!response.ok) throw new Error(`Serviço externo: ${response.status}`);
  return (await response.json()) as T;
}

function urlAt(base: string, params: Record<string, string>) {
  const url = new URL(base);
  url.search = new URLSearchParams(params).toString();
  return url;
}

async function geocode(destination: string): Promise<Coordinates | null> {
  const results = await json<{ lat: string; lon: string; display_name: string }[]>(
    urlAt(process.env.ROTAS_GEOCODER_URL || "https://nominatim.openstreetmap.org/search", {
      q: destination,
      format: "jsonv2",
      limit: "1",
      featureType: "settlement",
      "accept-language": "pt",
    }),
    4500,
  );
  if (!Array.isArray(results)) throw new Error("Resposta inesperada do geocodificador");
  if (!results[0]) return null;
  const { lat: rawLat, lon: rawLon, display_name } = results[0];
  const lat = Number(rawLat),
    lon = Number(rawLon);
  if (!Number.isFinite(lat) || Math.abs(lat) > 90 || !Number.isFinite(lon) || Math.abs(lon) > 180)
    throw new Error("Coordenadas inválidas");
  return { lat, lon, name: display_name || destination };
}

const category: Record<string, string> = {
  museum: "Museu",
  viewpoint: "Mirante",
  gallery: "Galeria",
  attraction: "Atração",
  zoo: "Zoológico",
  aquarium: "Aquário",
  theme_park: "Parque temático",
};

type Element = { type: string; id: number; tags?: Record<string, string> };
function osmPlaces(elements: Element[]): Place[] {
  const unique = new Set<string>();
  return elements
    .filter(
      ({ type, id, tags }) =>
        /^(node|way|relation)$/.test(type) && Number.isSafeInteger(id) && !!tags?.name?.trim(),
    )
    .sort((a, b) => Number(!!b.tags?.wikidata) - Number(!!a.tags?.wikidata))
    .flatMap(({ type, id, tags }) => {
      const name = tags?.["name:pt"] || tags?.name || "";
      if (unique.has(name.toLowerCase())) return [];
      unique.add(name.toLowerCase());
      return [
        {
          name,
          description: category[tags?.tourism ?? ""] || "Ponto de interesse",
          url: `https://www.openstreetmap.org/${type}/${id}`,
        },
      ];
    })
    .slice(0, 8);
}

async function overpass(point: Coordinates) {
  const query = `[out:json][timeout:5];nwr(around:4500,${point.lat.toFixed(5)},${point.lon.toFixed(5)})[tourism~"^(museum|viewpoint|gallery|attraction|zoo|aquarium|theme_park)$"][name];out tags 55;`;
  const data = await json<{ elements?: Element[]; remark?: string }>(
    urlAt(process.env.ROTAS_OVERPASS_URL || "https://overpass-api.de/api/interpreter", {
      data: query,
    }),
    6500,
  );
  if (!Array.isArray(data.elements) || data.remark) throw new Error("Overpass indisponível");
  return osmPlaces(data.elements);
}

const landmark =
  /\b(museu|museum|miradouro|mirante|aquário|zoológico|parque|praça|teatro|catedral|basílica|igreja|mosteiro|castelo|fortaleza|palácio|mercado|jardim|biblioteca|centro cultural|monumento|pinacoteca|galeria|memorial)\b/i;
const excluded = /estação|metrô|linha |rodovia|projeto |distrito|subprefeitura|\(bairro\)/i;
async function wikipedia(point: Coordinates) {
  const data = await json<{
    query?: { geosearch?: { pageid: number; title: string }[] };
    error?: unknown;
  }>(
    urlAt("https://pt.wikipedia.org/w/api.php", {
      action: "query",
      list: "geosearch",
      gscoord: `${point.lat}|${point.lon}`,
      gsradius: "8000",
      gslimit: "80",
      format: "json",
      maxlag: "5",
    }),
    5000,
  );
  if (data.error || !Array.isArray(data.query?.geosearch))
    throw new Error("Wikipédia indisponível");
  return data.query.geosearch
    .filter(
      ({ pageid, title }) =>
        Number.isSafeInteger(pageid) &&
        typeof title === "string" &&
        landmark.test(title) &&
        !excluded.test(title),
    )
    .slice(0, 8)
    .map(({ pageid, title }) => ({
      name: title,
      description: "Ponto de interesse próximo ao centro",
      url: `https://pt.wikipedia.org/?curid=${pageid}`,
    }));
}

async function discover(destination: string): Promise<Discovery> {
  let point: Coordinates | null;
  try {
    point = await geocode(destination);
  } catch {
    return {
      places: [],
      notice:
        "Não foi possível localizar a cidade agora. Os links de hospedagem continuam disponíveis.",
      transient: true,
    };
  }
  if (!point)
    return {
      places: [],
      notice: "Não encontramos essa cidade no mapa. Tente informar a cidade e o país.",
    };
  const location = point.name;
  try {
    const places = await overpass(point);
    if (places.length) return { places, location, source: "osm" };
  } catch {
    /* Public endpoint may be rate-limited or unavailable. */
  }
  try {
    const places = await wikipedia(point);
    if (places.length) return { places, location, source: "wikipedia" };
    return {
      places: [],
      location,
      notice:
        "Não encontramos pontos turísticos nas fontes consultadas. Isso não significa que a cidade não tenha atrações.",
    };
  } catch {
    return {
      places: [],
      location,
      notice:
        "A consulta de atrações não respondeu agora. Você ainda pode pesquisar hospedagem e comparar preços.",
      transient: true,
    };
  }
}

async function findPlaces(destination: string): Promise<Discovery> {
  const key = destination
    .toLowerCase()
    .replace(/\s*,\s*/g, ",")
    .replace(/\s+/g, " ");
  const now = Date.now();
  const cached = cache.get(key);
  if (cached && cached.until > now) return cached.value;
  if (busy || now - lastRequest < 1100)
    return {
      places: [],
      notice: "A pesquisa de atrações está ocupada. Tente novamente em instantes.",
      transient: true,
    };
  busy = true;
  lastRequest = now;
  const value = discover(destination).finally(() => {
    busy = false;
  });
  cache.set(key, { until: now + 12 * 3600_000, value });
  if (cache.size > 180) {
    const oldest = cache.keys().next().value;
    if (oldest !== undefined) cache.delete(oldest);
  }
  const data = await value;
  if (data.transient) cache.delete(key);
  return data;
}

export async function openPlan(trip: Trip, extraNotice?: string) {
  const found = await findPlaces(trip.destination);
  return {
    ...assemble(trip, {
      mode: "open",
      stays: [],
      places: found.places,
      notices: [extraNotice, found.notice].filter((item): item is string => !!item),
    }),
    placeSource: found.source,
    resolvedLocation: found.location,
  };
}
