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
  await result.getByRole("button", { name: "Melhor época", exact: true }).click();
  await expect(
    result.getByRole("heading", { name: "Guia climático ainda indisponível para este destino" }),
  ).toBeVisible();
  await result.getByRole("button", { name: "Orçamento", exact: true }).click();
  const group = result.getByRole("group", { name: /Cenário A/ });
  await group.getByLabel("Hospedagem (R$)").fill("900");
  await expect(result.getByRole("link", { name: "Baixar orçamento em Markdown" })).toBeVisible();
});

test("compara dois cenários em BRL, mantém a duração e inclui os valores no Markdown", async ({
  page,
  baseURL,
}) => {
  await page.route(/^https?:/, (route) =>
    new URL(route.request().url()).origin === baseURL ? route.continue() : route.abort(),
  );
  const trip = {
    destination: "São Paulo, Brasil",
    arrival: dateIn(20),
    departure: dateIn(23),
    adults: 2,
  };
  await planTrip(page, trip);
  const result = page.getByRole("region", { name: "Seu plano de viagem" });
  const budget = result.getByRole("button", { name: "Orçamento", exact: true });
  await budget.click();
  const a = result.getByRole("group", { name: /Cenário A/ });
  const b = result.getByRole("group", { name: /Cenário B/ });
  await a.getByLabel("Hospedagem (R$)").fill("1.200,50");
  await expect(a.getByText("Subtotal do grupo", { exact: true })).toBeVisible();
  await expect(a.getByText(/Falta cotar: voos de ida e volta, transporte local/)).toBeVisible();
  await a.getByLabel("Voos de ida e volta (R$)").fill("500");
  await a.getByLabel("Transporte local (R$)").fill("0");
  await expect(a.getByText("Total do grupo", { exact: true })).toBeVisible();
  await expect(a.getByText(/850,25 por pessoa/)).toBeVisible();
  await b.getByLabel("Hospedagem (R$)").fill("1100");
  await b.getByLabel("Chegada alternativa").fill(dateIn(27));
  await expect(b.getByLabel("Hospedagem (R$)")).toHaveValue("");
  const d = new Intl.DateTimeFormat("pt-BR", { timeZone: "UTC" });
  await expect(
    b.getByText(`${d.format(new Date(dateIn(27)))} – ${d.format(new Date(dateIn(30)))} · 3 noites`),
  ).toBeVisible();
  await b.getByLabel("Hospedagem (R$)").fill("950");
  await b.getByLabel("Voos de ida e volta (R$)").fill("400");
  await b.getByLabel("Carro alugado e extras (R$)").fill("200");
  await expect(result.getByText(/Cenário B: R\$\s150,50 a menos/)).toBeVisible();
  await expect(result.getByText(/Transporte local: R\$\s200,00 a mais/)).toBeVisible();
  await result.getByRole("button", { name: "Melhor época", exact: true }).click();
  await expect(result.getByRole("heading", { name: "Quando ir a São Paulo (SP)?" })).toBeVisible();
  await result.getByText("Ver os 12 meses", { exact: true }).click();
  await expect(result.getByRole("row")).toHaveCount(13);
  await expect(result.getByRole("rowheader", { name: /agosto/i })).toBeVisible();
  await expect(result.getByRole("link", { name: "Open-Meteo / ERA5" })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await budget.click();
  await expect(b.getByLabel("Hospedagem (R$)")).toHaveValue("950");
  const [budgetFile] = await Promise.all([
    page.waitForEvent("download"),
    result.getByRole("link", { name: "Baixar orçamento em Markdown" }).click(),
  ]);
  expect(budgetFile.suggestedFilename()).toBe(`orcamento-${trip.arrival}.md`);
  const budgetText = await readFile(await budgetFile.path(), "utf8");
  expect(budgetText).toContain(`Período: ${dateIn(27)} a ${dateIn(30)}`);
  expect(budgetText).toMatch(/Cenário B: R\$\s150,50 a menos/);
  await result.getByRole("button", { name: "Roteiro", exact: true }).click();
  const [routeFile] = await Promise.all([
    page.waitForEvent("download"),
    result.getByRole("link", { name: "Baixar roteiro em Markdown" }).click(),
  ]);
  const routeText = await readFile(await routeFile.path(), "utf8");
  expect(routeText).toContain("Museu do Teste");
  expect(routeText).toContain("## Cenários de orçamento");
});

test("mostra clima antes de escolher datas só para destinos com dados", async ({
  page,
  baseURL,
}) => {
  await page.route(/^https?:/, (route) =>
    new URL(route.request().url()).origin === baseURL ? route.continue() : route.abort(),
  );
  await page.goto("/");
  await page.getByRole("textbox", { name: "Destino" }).fill("Recife, PE");
  await page.getByRole("button", { name: "Enviar resposta" }).click();
  await page.getByText("Ver melhor época antes de escolher as datas").click();
  await expect(page.getByRole("heading", { name: "Quando ir a Recife (PE)?" })).toBeVisible();
  await expect(page.getByText("novembro 25 mm", { exact: true })).toBeVisible();
});
