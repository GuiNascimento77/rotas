import { useMutation } from "@tanstack/react-query";
import { ExternalLink, LoaderCircle, Wallet } from "lucide-react";
import { useState, type FormEvent } from "react";
import { quoteSummary, type Stay, type StayDates } from "../../../api/travel/model";
import { quoteMutation } from "../../queries/travel";
import { money, parseBRL } from "../../lib/trip-budget";

export function BudgetEditor({
  budget,
  onChange,
}: {
  budget?: number;
  onChange: (value?: number) => void;
}) {
  const [draft, setDraft] = useState(() => budget?.toLocaleString("pt-BR") ?? "");
  const [message, setMessage] = useState("");
  const [invalid, setInvalid] = useState(false);

  function apply(event: FormEvent) {
    event.preventDefault();
    const value = parseBRL(draft);
    if (value === undefined) {
      setInvalid(true);
      setMessage("Digite um valor válido em reais, como 1.500,00.");
      return;
    }
    setInvalid(false);
    onChange(value);
    setMessage(`Teto aplicado: ${money.format(value)}.`);
  }

  return (
    <form className="budget-editor" onSubmit={apply} noValidate>
      <label htmlFor="stay-budget" id="stay-budget-label">
        <Wallet size={17} /> Teto para a estadia toda
      </label>
      <p id="stay-budget-help">
        Opcional. Você pode definir ou alterar o teto depois de ver os preços.
      </p>
      <div className="budget-controls">
        <input
          id="stay-budget"
          aria-labelledby="stay-budget-label"
          inputMode="decimal"
          maxLength={20}
          value={draft}
          placeholder="Ex.: 1.500,00"
          aria-describedby="stay-budget-help stay-budget-message"
          aria-invalid={invalid}
          onChange={(event) => {
            setDraft(event.currentTarget.value);
            setInvalid(false);
            setMessage("");
          }}
        />
        <button className="stay-action" type="submit">
          Aplicar teto
        </button>
        {budget !== undefined && (
          <button
            className="budget-skip"
            type="button"
            onClick={() => {
              onChange();
              setDraft("");
              setInvalid(false);
              setMessage("Teto removido.");
              document.getElementById("stay-budget")?.focus({ preventScroll: true });
            }}
          >
            Remover teto
          </button>
        )}
      </div>
      <output id="stay-budget-message" className={invalid ? "form-error" : undefined}>
        {message}
      </output>
    </form>
  );
}

export function HotelQuote({
  trip,
  available,
  budget,
}: {
  trip: StayDates;
  available: boolean;
  budget?: number;
}) {
  const quote = useMutation(quoteMutation);
  const result = quote.data?.status === "ok" ? quote.data : undefined;
  const summary = result && quoteSummary(result.stays);
  const failed = quote.isError || quote.data?.status === "unavailable";
  return (
    <section className="hotel-quote" aria-label="Cotação automática">
      <div className="quote-head">
        <div>
          <h4>Cotação automática</h4>
          <p>
            {available
              ? "Valores encontrados no Google Hotéis para suas datas e número de adultos."
              : "Indisponível nesta versão sem chave. Use os links e compare os totais abaixo."}
          </p>
        </div>
        {available && !result && (
          <button
            className="stay-action"
            type="button"
            disabled={quote.isPending}
            onClick={() => {
              const { destination, arrival, departure, adults } = trip;
              quote.mutate({ destination, arrival, departure, adults });
            }}
          >
            {quote.isPending && <LoaderCircle className="spin" size={15} aria-hidden="true" />}
            {quote.isPending
              ? "Consultando…"
              : quote.data || quote.isError
                ? "Tentar cotar novamente"
                : "Consultar preços agora"}
          </button>
        )}
      </div>
      <output className="quote-message">
        {quote.isPending && <span>Buscando preços para a estadia…</span>}
        {failed && (
          <span>
            A cotação não respondeu. Você ainda pode buscar e comparar preços manualmente.
          </span>
        )}
        {quote.data?.status === "busy" && (
          <span>
            Limite temporário de consultas atingido. Tente em um minuto ou compare manualmente.
          </span>
        )}
        {quote.data?.status === "disabled" && (
          <span>A cotação não está disponível. Use a comparação manual abaixo.</span>
        )}
      </output>
      <div aria-live="polite">
        {result && (
          <>
            {summary ? (
              <>
                <dl className="quote-stats">
                  <div>
                    <dt>Menor total</dt>
                    <dd>{money.format(summary.minimum)}</dd>
                  </div>
                  <div>
                    <dt>Total mediano</dt>
                    <dd>{money.format(summary.median)}</dd>
                  </div>
                  <div>
                    <dt>Maior total</dt>
                    <dd>{money.format(summary.maximum)}</dd>
                  </div>
                </dl>
                <p>
                  Amostra de {summary.count}{" "}
                  {summary.count === 1 ? "opção exibida" : "opções exibidas"} com total informado,
                  não uma estimativa de toda a cidade.
                </p>
              </>
            ) : (
              <p>
                {result.stays.length
                  ? "Nenhuma opção informou o total da estadia."
                  : "Nenhuma hospedagem retornou para essas datas."}{" "}
                Use a comparação manual abaixo.
              </p>
            )}
            <p>
              Consulta em {new Date(result.checkedAt).toLocaleString("pt-BR")}. Confirme valores,
              taxas e disponibilidade na fonte.
            </p>
          </>
        )}
      </div>
      {result && <StayCards stays={result.stays} budget={budget} />}
    </section>
  );
}

export function StayCards({ stays, budget }: { stays: Stay[]; budget?: number }) {
  return stays.map((stay, i) => (
    <article className="result-item" key={`${stay.name}-${i}`}>
      <div>
        <h4>{stay.name}</h4>
        <p>{stay.description}</p>
        <div className="result-links">
          <a href={stay.url} target="_blank" rel="noreferrer">
            Ver hospedagem <ExternalLink size={13} />
          </a>
          {stay.source && (
            <a href={stay.source} target="_blank" rel="noreferrer">
              Fonte do preço <ExternalLink size={13} />
            </a>
          )}
        </div>
      </div>
      <div className="result-price">
        {stay.range ? (
          <>
            <b>{stay.range.map((v) => money.format(v)).join(" – ")}</b>
            <small>faixa ilustrativa / noite</small>
          </>
        ) : stay.total !== undefined ? (
          <>
            <b>{money.format(stay.total)}</b>
            <small>total informado</small>
            {budget !== undefined && (
              <span className={stay.total <= budget ? "budget-ok" : "budget-out"}>
                {stay.total <= budget ? "Dentro do orçamento" : "Acima do orçamento"}
              </span>
            )}
          </>
        ) : stay.nightly !== undefined ? (
          <>
            <b>{money.format(stay.nightly)}</b>
            <small>por noite · total não informado</small>
          </>
        ) : (
          <small>Preço não informado</small>
        )}
      </div>
    </article>
  ));
}
