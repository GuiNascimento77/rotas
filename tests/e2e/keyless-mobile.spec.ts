import { readFile } from "node:fs/promises";
import { expect, test, type Page } from "@playwright/test";

function dateIn(days: number) {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

async function planTrip(
  page: Page,
  trip: { destination: string; arrival: string; departure: string; adults: number },
) {
  await page.goto("/");
  const destination = page.getByRole("textbox", { name: "Destino" });
  const send = page.getByRole("button", { name: "Enviar resposta" });
  await expect(destination).toBeEnabled();
  await destination.fill(trip.destination);
  await send.click();
  await page.getByLabel("Chegada").fill(trip.arrival);
  await page.getByLabel("Saída").fill(trip.departure);
  await send.click();
  await page.getByLabel("Número de adultos").selectOption(String(trip.adults));
  await send.click();
  const planResponse = page.waitForResponse(
    (response) => new URL(response.url()).pathname === "/api/rpc/travel/plan",
  );
  await page.getByRole("button", { name: "Ainda não sei quanto gastar" }).click();
  const plan = await planResponse;
  expect(plan.ok()).toBe(true);
  expect(plan.request().postDataJSON().json).toStrictEqual(trip);
}

test("monta roteiro e compara hospedagem no celular sem chave", async ({ page, baseURL }) => {
  const trip = {
    destination: "São Paulo, Brasil",
    arrival: dateIn(20),
    departure: dateIn(23),
    adults: 3,
  };
  const requests: string[] = [];
  await page.route(/^https?:/, (route) => {
    const url = new URL(route.request().url());
    if (url.origin !== baseURL) return route.abort();
    if (url.pathname.startsWith("/api/rpc/travel/")) requests.push(url.pathname.split("/").at(-1)!);
    return route.continue();
  });

  await planTrip(page, trip);

  const result = page.getByRole("region", { name: "Seu plano de viagem" });
  const unlimited = result.getByText("Sem teto de hospedagem");
  await expect(unlimited).toBeVisible();
  await expect(
    result.getByText("Indisponível nesta versão sem chave.", { exact: false }),
  ).toBeVisible();
  await expect(result.getByRole("button", { name: "Consultar preços agora" })).toHaveCount(0);
  const option1 = result.getByRole("textbox", { name: "Opção 1" });
  const option2 = result.getByRole("textbox", { name: "Opção 2" });
  await option1.fill("850");
  await option2.fill("1.250");
  await expect(result.getByText("Menor valor", { exact: true })).toBeVisible();

  await result.getByRole("textbox", { name: "Teto para a estadia toda" }).fill("1.000");
  await result.getByRole("button", { name: "Aplicar teto" }).click();
  const below = result.getByText(/150,00 abaixo do orçamento/);
  const above = result.getByText(/250,00 acima do orçamento/);
  await expect(below).toBeVisible();
  await expect(above).toBeVisible();

  const itinerary = result.getByRole("button", { name: "Roteiro", exact: true });
  const stays = result.getByRole("button", { name: "Hospedagem", exact: true });
  const museum = result.getByRole("link", { name: "Museu do Teste" });
  const osmLink = "https://www.openstreetmap.org/node/101";
  await itinerary.click();
  await expect(museum).toBeVisible();
  await expect(museum).toHaveAttribute("href", osmLink);
  await stays.click();
  await expect(option1).toHaveValue("850");
  await expect(option2).toHaveValue("1.250");
  await expect(above).toBeVisible();

  await result.getByRole("button", { name: "Remover teto" }).click();
  await expect(unlimited).toBeVisible();
  await expect(below).toHaveCount(0);
  await expect(above).toHaveCount(0);
  await itinerary.click();
  await expect(museum).toBeVisible();
  await expect(museum).toHaveAttribute("href", osmLink);
  await stays.click();
  await expect(option1).toHaveValue("850");
  await expect(option2).toHaveValue("1.250");
  const exportLink = result.getByRole("link", { name: "Baixar roteiro em Markdown" });
  await expect(exportLink).toHaveCount(0);
  await itinerary.click();
  const apiRequestsBeforeDownload = [...requests];
  const [download] = await Promise.all([page.waitForEvent("download"), exportLink.click()]);
  expect(download.suggestedFilename()).toBe(`roteiro-${trip.arrival}.md`);
  expect(await readFile(await download.path(), "utf8")).toBe(
    [
      "# Roteiro: São Paulo, Brasil",
      "",
      `- Chegada: ${trip.arrival}`,
      `- Saída: ${trip.departure}`,
      "",
      "## Dia 1 — Primeiros passos",
      "",
      `- [Museu do Teste](<${osmLink}>)`,
      "",
      "## Dia 2 — Explore mais de São Paulo",
      "",
      "- [Mirante do Teste](<https://www.openstreetmap.org/node/102>)",
      "",
      "Localização: [© colaboradores do OpenStreetMap](https://www.openstreetmap.org/copyright)",
      "",
    ].join("\n"),
  );
  expect(requests).toEqual(apiRequestsBeforeDownload);
  expect(requests.filter((request) => request !== "status")).toEqual(["plan"]);
});

test("não oferece download quando não há atrações", async ({ page, baseURL }) => {
  await page.route(/^https?:/, (route) =>
    new URL(route.request().url()).origin === baseURL ? route.continue() : route.abort(),
  );
  await planTrip(page, {
    destination: "Cidade inexistente",
    arrival: dateIn(20),
    departure: dateIn(23),
    adults: 2,
  });
  const result = page.getByRole("region", { name: "Seu plano de viagem" });
  await result.getByRole("button", { name: "Roteiro", exact: true }).click();
  await expect(result.getByText("Sem atrações para montar um roteiro.")).toBeVisible();
  await expect(result.getByRole("link", { name: "Baixar roteiro em Markdown" })).toHaveCount(0);
});
