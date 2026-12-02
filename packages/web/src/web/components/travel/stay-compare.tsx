import { ExternalLink, Wallet } from "lucide-react";
import { useState } from "react";
import type { Trip } from "../../../api/travel/model";

export const money = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

export function parseBRL(value: string) {
  const clean = value
    .trim()
    .replace(/^R\$\s*/i, "")
    .replace(/\s/g, "");
  if (!/^\d+(?:[,.]\d{1,2})?$/.test(clean) && !/^\d{1,3}(?:\.\d{3})+(?:,\d{1,2})?$/.test(clean))
    return undefined;
  const number = Number(
    clean.includes(",") || /^\d{1,3}(\.\d{3})+$/.test(clean)
      ? clean.replace(/\./g, "").replace(",", ".")
      : clean,
  );
  return number >= 1 && number <= 10_000_000 ? number : undefined;
}

export function StudyStays({
  trip,
  location,
  budget,
}: {
  trip: Trip;
  location?: string;
  budget?: number;
}) {
  const [offers, setOffers] = useState(["", "", ""]);
  const prices = offers.map(parseBRL);
  const valid = prices.filter((value): value is number => value !== undefined);
  const cheapest = valid.length > 1 ? Math.min(...valid) : undefined;
  const destination = location || trip.destination;
  const booking = new URL("https://www.booking.com/searchresults.pt-br.html");
  booking.search = new URLSearchParams({
    ss: destination,
    checkin: trip.arrival,
    checkout: trip.departure,
    group_adults: String(trip.adults),
    group_children: "0",
    selected_currency: "BRL",
  }).toString();
  const google = `https://www.google.com/travel/search?${new URLSearchParams({ q: `Hotéis em ${destination}`, hl: "pt-BR", curr: "BRL" })}`;
  return (
    <div className="manual-stays">
      <div className="manual-top">
        <strong>Pesquise preços nas fontes</strong>
        <p>Confira as datas, a ocupação, a moeda e as taxas antes de anotar o total.</p>
        <div className="manual-links">
          <a href={booking.href} target="_blank" rel="noreferrer">
            Buscar na Booking.com com suas datas <ExternalLink size={14} />
          </a>
          <a href={google} target="_blank" rel="noreferrer">
            Ver opções no Google Hotéis <ExternalLink size={14} />
          </a>
        </div>
      </div>
      <fieldset className="manual-compare">
        <legend>
          <Wallet size={17} /> Compare até três opções
        </legend>
        <p>
          Informe o valor total em reais para a estadia toda, já com taxas. Os valores são anotados
          por você e ficam só nesta página.
        </p>
        {offers.map((value, index) => {
          const total = prices[index];
          const delta =
            total === undefined || budget === undefined
              ? undefined
              : Math.round((budget - total) * 100) / 100;
          const invalid = !!value.trim() && total === undefined;
          return (
            <div className="manual-row" key={index}>
              <label id={`stay-label-${index}`} htmlFor={`stay-offer-${index}`}>
                Opção {index + 1}
              </label>
              <input
                id={`stay-offer-${index}`}
                aria-labelledby={`stay-label-${index}`}
                value={value}
                inputMode="decimal"
                placeholder="Ex.: 850,00"
                maxLength={24}
                aria-invalid={invalid}
                aria-describedby={`stay-diff-${index}`}
                onChange={(e) => {
                  const next = e.currentTarget.value;
                  setOffers((prev) => prev.map((entry, i) => (i === index ? next : entry)));
                }}
              />
              <span
                id={`stay-diff-${index}`}
                className={delta === undefined ? "" : delta < 0 ? "budget-out" : "budget-ok"}
                aria-live="polite"
              >
                {invalid
                  ? "Digite um total válido."
                  : delta === undefined
                    ? total !== undefined && total === cheapest
                      ? "Menor valor"
                      : ""
                    : `${total === cheapest ? "Menor valor · " : ""}${delta === 0 ? "No limite do orçamento" : `${money.format(Math.abs(delta))} ${delta > 0 ? "abaixo" : "acima"} do orçamento`}`}
              </span>
            </div>
          );
        })}
      </fieldset>
    </div>
  );
}
