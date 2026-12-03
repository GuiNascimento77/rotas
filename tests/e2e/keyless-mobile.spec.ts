import { expect, test } from "@playwright/test";

function dateIn(days: number) {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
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
  expect(requests.filter((request) => request !== "status")).toEqual(["plan"]);
});
