import { base } from "../__core/app";
import type { Quote } from "../travel/model";
import { quoteSchema, tripSchema } from "../travel/validation";
import { demoDestinations } from "../travel/destinations";
import { demo } from "../travel/demo";
import { openPlan } from "../travel/open";
import { quoteHotels } from "../travel/provider";

const cache = new Map<string, { until: number; result: Promise<Quote> }>();
const recent: number[] = [];

function getSearchKey() {
  return process.env.ROTAS_MODE === "demo" ? undefined : process.env.SERPAPI_API_KEY?.trim();
}

export const travel = {
  status: base.handler(() => ({
    mode: process.env.ROTAS_MODE === "demo" ? ("demo" as const) : ("open" as const),
    quoteAvailable: Boolean(getSearchKey()),
    demoDestinations: demoDestinations(),
  })),
  plan: base
    .input(tripSchema)
    .handler(({ input }) => (process.env.ROTAS_MODE === "demo" ? demo(input) : openPlan(input))),
  quote: base.input(quoteSchema).handler(async ({ input }): Promise<Quote> => {
    const key = getSearchKey();
    if (!key) return { status: "disabled" };
    const now = Date.now();
    const id = JSON.stringify([
      input.destination.toLowerCase(),
      input.arrival,
      input.departure,
      input.adults,
    ]);
    for (const [cacheKey, item] of cache) if (item.until <= now) cache.delete(cacheKey);
    const cached = cache.get(id);
    if (cached) return cached.result;
    while (recent.length && recent[0] <= now - 60_000) recent.shift();
    if (recent.length >= 10) return { status: "busy" };
    recent.push(now);
    if (cache.size >= 150) {
      const oldest = cache.keys().next().value;
      if (oldest !== undefined) cache.delete(oldest);
    }
    const result = quoteHotels(input, key);
    cache.set(id, { until: now + 15 * 60_000, result });
    const data = await result;
    if (data.status !== "ok" && cache.get(id)?.result === result) cache.delete(id);
    return data;
  }),
};
