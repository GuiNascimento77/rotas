// Start the real app in open mode with local provider responses and no price key.
const providers = Bun.serve({
  hostname: "127.0.0.1",
  port: 0,
  fetch(request) {
    const url = new URL(request.url);
    if (url.pathname === "/nominatim" && url.searchParams.get("q") === "São Paulo, Brasil") {
      return Response.json([
        { lat: "-23.5505", lon: "-46.6333", display_name: "São Paulo, Brasil" },
      ]);
    }
    if (url.pathname === "/nominatim" && url.searchParams.get("q") === "Cidade inexistente") {
      return Response.json([]);
    }
    if (
      url.pathname === "/overpass" &&
      url.searchParams.get("data")?.includes("-23.55050,-46.63330")
    ) {
      return Response.json({
        elements: [
          { type: "node", id: 101, tags: { name: "Museu do Teste", tourism: "museum" } },
          { type: "node", id: 102, tags: { name: "Mirante do Teste", tourism: "viewpoint" } },
        ],
      });
    }
    return new Response("Provider fixture not found", { status: 404 });
  },
});

const app = Bun.spawn(["bun", "run", "dev"], {
  env: {
    ...process.env,
    ROTAS_MODE: "open",
    SERPAPI_API_KEY: "",
    ROTAS_GEOCODER_URL: new URL("/nominatim", providers.url).href,
    ROTAS_OVERPASS_URL: new URL("/overpass", providers.url).href,
  },
  stdout: "inherit",
  stderr: "inherit",
});

process.on("SIGTERM", () => app.kill());
const code = await app.exited;
await providers.stop(true);
process.exitCode = code;
