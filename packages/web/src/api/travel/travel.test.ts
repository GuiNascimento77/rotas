import { call } from "@orpc/server";
import { travel } from "../routes/travel";
import { afterEach, expect, test } from "bun:test";
import { demo } from "./demo";
import { demoDestinations, resolveDemoCity } from "./destinations";
import { dayMs, quoteSummary, type Trip } from "./model";
import { openPlan } from "./open";
import { quoteHotels, parseHotels } from "./provider";
import { quoteSchema, tripSchema } from "./validation";

const date = (offset: number) => new Date(Date.now() + offset * dayMs).toISOString().slice(0, 10);
const trip: Trip = {
  destination: "Lisboa",
  arrival: date(10),
  departure: date(13),
  adults: 2,
  budget: 1250,
};
const realFetch = globalThis.fetch;
afterEach(() => {
  globalThis.fetch = realFetch;
});

test("valida datas, duração e número de adultos", () => {
  expect(tripSchema.safeParse(trip).success).toBe(true);
  expect(tripSchema.safeParse({ ...trip, departure: trip.arrival }).success).toBe(false);
  expect(tripSchema.safeParse({ ...trip, arrival: date(-1) }).success).toBe(false);
  expect(tripSchema.safeParse({ ...trip, departure: date(41) }).success).toBe(false);
  expect(tripSchema.safeParse({ ...trip, adults: 7 }).success).toBe(false);
});

test("demonstração rotula faixas fictícias, não inventa dados para outro destino e monta os dias sugeridos", () => {
  const sample = demo(trip);
  expect(sample.mode).toBe("demo");
  expect(sample.stays.every((stay) => !!stay.range && !stay.total)).toBe(true);
  expect(sample.itinerary).toHaveLength(3);
  expect(demo({ ...trip, destination: "Sapporo" }).stays).toEqual([]);
});

test("usa valores do provedor, ordena pelo total e não estima totais omitidos", () => {
  const stays = parseHotels(
    {
      properties: [
        {
          name: "Sem total",
          rate_per_night: { extracted_lowest: 120 },
          link: "javascript:alert(1)",
        },
        { name: "Acima", total_rate: { extracted_lowest: 1400 } },
        { name: "Dentro", total_rate: { extracted_lowest: 800 } },
      ],
    },
    trip,
  );
  expect(stays.map((stay) => stay.name)).toEqual(["Dentro", "Acima", "Sem total"]);
  expect(stays[0].total).toBe(800);
  expect(stays[2].total).toBeUndefined();
  expect(stays[2].url).toStartWith("https://www.google.com/maps/search/");
});

test("orçamento é opcional e a entrada da cotação não contém teto", () => {
  expect(tripSchema.safeParse({ ...trip, budget: undefined }).success).toBe(true);
  expect(tripSchema.safeParse({ ...trip, budget: 0 }).success).toBe(false);
  expect(quoteSchema.parse(trip)).not.toHaveProperty("budget");
  expect(quoteSchema.safeParse({ ...trip, departure: trip.arrival }).success).toBe(false);
});

test("cotação usa apenas a busca de hotéis com datas, adultos e BRL; resume totais da amostra", async () => {
  let calls = 0;
  globalThis.fetch = Object.assign(
    async (input: Parameters<typeof fetch>[0]) => {
      calls++;
      const url = new URL(String(input));
      expect(url.hostname).toBe("serpapi.com");
      expect(url.searchParams.get("engine")).toBe("google_hotels");
      expect(url.searchParams.get("check_in_date")).toBe(trip.arrival);
      expect(url.searchParams.get("check_out_date")).toBe(trip.departure);
      expect(url.searchParams.get("adults")).toBe("2");
      expect(url.searchParams.get("currency")).toBe("BRL");
      expect(url.searchParams.has("budget")).toBe(false);
      return Response.json({
        properties: [
          { name: "Hotel A", total_rate: { extracted_lowest: 920 } },
          { name: "Hotel B", total_rate: { extracted_lowest: 1400 } },
          { name: "Apenas diária", rate_per_night: { extracted_lowest: 100 } },
        ],
      });
    },
    { preconnect: realFetch.preconnect },
  );
  const result = await quoteHotels(trip, "test-key");
  expect(result.status).toBe("ok");
  if (result.status !== "ok") throw new Error("Cotação simulada falhou");
  expect(result.checkedAt).toBeTruthy();
  expect(calls).toBe(1);
  expect(quoteSummary(result.stays)).toEqual({
    count: 2,
    minimum: 920,
    median: 1160,
    maximum: 1400,
  });
  expect(quoteSummary(result.stays.slice(2))).toBeUndefined();
});

test("cotação distingue falta de resultados de falhas do provedor", async () => {
  globalThis.fetch = Object.assign(async () => new Response(null, { status: 429 }), {
    preconnect: realFetch.preconnect,
  });
  expect(await quoteHotels(trip, "test-key")).toEqual({ status: "unavailable" });
  globalThis.fetch = Object.assign(async () => Response.json({ properties: [] }), {
    preconnect: realFetch.preconnect,
  });
  expect(await quoteHotels(trip, "test-key")).toMatchObject({ status: "ok", stays: [] });
});

test("catálogo aceita nomes e apelidos conhecidos, mas não correspondências parciais", () => {
  expect(demoDestinations()).toEqual(["Lisboa", "Rio de Janeiro", "Buenos Aires"]);
  expect(resolveDemoCity(" LISBON, Portugal ")).toBe("Lisboa");
  expect(resolveDemoCity("Río de   Janeiro")).toBe("Rio de Janeiro");
  expect(resolveDemoCity("São Paulo")).toBeUndefined();
  expect(resolveDemoCity("Nova Lisboa")).toBeUndefined();
  expect(demo({ ...trip, destination: "Lisbon, Portugal" }).stays).toHaveLength(3);
});

test("pesquisa sem chave usa fonte alternativa, não gera preços e reutiliza resultado do destino", async () => {
  const calls: string[] = [];
  globalThis.fetch = Object.assign(
    async (input: Parameters<typeof fetch>[0]) => {
      const url = new URL(String(input));
      calls.push(url.hostname);
      if (url.hostname === "nominatim.openstreetmap.org") {
        expect(url.searchParams.get("q")).toBe("São Paulo, Brasil");
        return Response.json([{ lat: "-23.55", lon: "-46.63", display_name: "São Paulo, Brasil" }]);
      }
      if (url.hostname === "overpass-api.de") return new Response(null, { status: 503 });
      return Response.json({
        query: {
          geosearch: [
            { pageid: 123, title: "Museu de Arte" },
            { pageid: 345, title: "Estação Sé" },
          ],
        },
      });
    },
    { preconnect: realFetch.preconnect },
  );
  const result = await openPlan({ ...trip, destination: "São Paulo, Brasil" });
  expect(result.mode).toBe("open");
  expect(result.stays).toEqual([]);
  expect(result.placeSource).toBe("wikipedia");
  expect(result.places.map((place) => place.name)).toEqual(["Museu de Arte"]);
  expect(result.itinerary[0].places[0].url).toBe("https://pt.wikipedia.org/?curid=123");
  await openPlan({ ...trip, destination: "São Paulo, Brasil", budget: 2000 });
  expect(calls).toEqual(["nominatim.openstreetmap.org", "overpass-api.de", "pt.wikipedia.org"]);
});

test("rota de cotação funciona só quando configurada, reaproveita buscas e limita novas consultas", async () => {
  const oldMode = process.env.ROTAS_MODE;
  const oldKey = process.env.SERPAPI_API_KEY;
  const context = { headers: new Headers() };
  let requests = 0;
  globalThis.fetch = Object.assign(
    async () => {
      requests++;
      return Response.json({
        properties: [{ name: "Teste", total_rate: { extracted_lowest: 1000 } }],
      });
    },
    { preconnect: realFetch.preconnect },
  );
  try {
    delete process.env.ROTAS_MODE;
    delete process.env.SERPAPI_API_KEY;
    const dates = quoteSchema.parse(trip);
    expect(await call(travel.quote, dates, { context })).toEqual({ status: "disabled" });
    expect(requests).toBe(0);
    process.env.SERPAPI_API_KEY = "fake-unit-test-key";
    expect(await call(travel.status, undefined, { context })).toMatchObject({
      mode: "open",
      quoteAvailable: true,
    });
    const first = await call(travel.quote, dates, { context });
    expect(first).toMatchObject({ status: "ok", stays: [{ name: "Teste", total: 1000 }] });
    expect(await call(travel.quote, dates, { context })).toEqual(first);
    expect(requests).toBe(1);
    for (let i = 1; i < 10; i++) {
      expect(
        await call(travel.quote, { ...dates, destination: `Cidade ${i}` }, { context }),
      ).toMatchObject({ status: "ok" });
    }
    expect(
      await call(travel.quote, { ...dates, destination: "Cidade extra" }, { context }),
    ).toEqual({ status: "busy" });
    expect(requests).toBe(10);
    process.env.ROTAS_MODE = "demo";
    expect(await call(travel.quote, dates, { context })).toEqual({ status: "disabled" });
  } finally {
    if (oldMode === undefined) delete process.env.ROTAS_MODE;
    else process.env.ROTAS_MODE = oldMode;
    if (oldKey === undefined) delete process.env.SERPAPI_API_KEY;
    else process.env.SERPAPI_API_KEY = oldKey;
  }
});
