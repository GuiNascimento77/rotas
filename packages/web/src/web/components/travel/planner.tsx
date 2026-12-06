import { useMutation, useQuery } from "@tanstack/react-query";
import {
  ArrowRight,
  ArrowUp,
  BedDouble,
  CalendarDays,
  CloudSun,
  Compass,
  Download,
  ExternalLink,
  LoaderCircle,
  MapPin,
  RotateCcw,
  Route,
  Wallet,
} from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { dayMs, nightsBetween, type Result, type Trip } from "../../../api/travel/model";
import { destinationList, resolveDemoCity } from "../../../api/travel/destinations";
import { planMutation, travelStatusQuery } from "../../queries/travel";
import { StudyStays } from "./stay-compare";
import { emptyScenario, money, parseBRL, scenarioTotals } from "../../lib/trip-budget";
import { findClimate } from "../../lib/climate";
import { ClimateGuide } from "./climate-guide";
import { ScenarioBudget, type Scenarios } from "./scenario-budget";
import { BudgetEditor, HotelQuote, StayCards } from "./hotel-quote";
import { itineraryDownload } from "./itinerary-export";

const prompts = [
  "Oi! Eu sou o assistente do Rotas. Pra qual cidade você quer viajar?",
  "Boa escolha! Quais são as datas de chegada e saída?",
  "Quantos adultos vão ficar na hospedagem?",
  "Já sabe quanto quer gastar com a estadia toda? Informe um teto em reais ou decida depois.",
];
const dateFmt = new Intl.DateTimeFormat("pt-BR", { timeZone: "UTC" });
const formatDate = (day: string) => dateFmt.format(new Date(day));
const nowDate = () => new Date().toISOString().slice(0, 10);
const tomorrow = (day: string) => new Date(Date.parse(day) + dayMs).toISOString().slice(0, 10);

export function Planner() {
  const [step, setStep] = useState(0);
  const [destination, setDestination] = useState("");
  const [arrival, setArrival] = useState("");
  const [departure, setDeparture] = useState("");
  const [adults, setAdults] = useState(2);
  const [budget, setBudget] = useState("");
  const [answers, setAnswers] = useState<string[]>([]);
  const [error, setError] = useState("");
  const [lastTrip, setLastTrip] = useState<Trip>();
  const mutation = useMutation(planMutation);
  const status = useQuery(travelStatusQuery);
  const mode = status.data?.mode;
  const samples = status.data?.demoDestinations ?? [];
  const modeText =
    mode === "demo"
      ? "Modo demonstração"
      : mode === "open"
        ? status.data?.quoteAvailable
          ? "Pesquisa aberta · cotação opcional"
          : "Pesquisa sem chave"
        : status.isError
          ? "Conexão indisponível"
          : "Verificando disponibilidade…";
  const history = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement | HTMLSelectElement | null>(null);
  const results = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (step > 0 && step < 4) input.current?.focus({ preventScroll: true });
  }, [step]);
  useEffect(() => {
    if (history.current && step > 0) history.current.scrollTop = history.current.scrollHeight;
  }, [step, mutation.isPending, mutation.data, mutation.isError]);
  useEffect(() => {
    if (mutation.data) results.current?.focus();
  }, [mutation.data]);

  function commit(answer: string) {
    setError("");
    setAnswers((values) => [...values, answer]);
    setStep(step + 1);
  }
  function choose(city: string) {
    if (!mode) return;
    const demoCity = mode === "demo" ? resolveDemoCity(city) : undefined;
    if (mode === "demo" && (!demoCity || !samples.includes(demoCity))) {
      setError(`Esse destino não faz parte da demonstração. Escolha ${destinationList(samples)}.`);
      input.current?.focus({ preventScroll: true });
      return;
    }
    setDestination(demoCity ?? city);
    commit(demoCity ?? city);
  }
  function submit(event: FormEvent) {
    event.preventDefault();
    if (step === 0) {
      if (destination.trim().length < 2) return setError("Escreva o nome do destino.");
      choose(destination.trim());
    } else if (step === 1) {
      const nights = nightsBetween(arrival, departure);
      if (!arrival || !departure || arrival < nowDate() || nights < 1 || nights > 30)
        return setError("Escolha datas futuras ou a partir de hoje, com 1 a 30 noites.");
      commit(`${formatDate(arrival)} a ${formatDate(departure)}`);
    } else if (step === 2) {
      commit(`${adults} ${adults === 1 ? "adulto" : "adultos"}`);
    } else if (step === 3) {
      const amount = parseBRL(budget);
      if (amount === undefined)
        return setError("Informe um orçamento válido, como 1.500 ou 1500,50.");
      finish(amount);
    }
  }
  function finish(amount?: number) {
    const trip = {
      destination,
      arrival,
      departure,
      adults,
      ...(amount === undefined ? {} : { budget: amount }),
    };
    setLastTrip(trip);
    commit(amount === undefined ? "Ainda não sei quanto gastar" : money.format(amount));
    mutation.mutate(trip);
  }
  function reset() {
    mutation.reset();
    setStep(0);
    setAnswers([]);
    setError("");
    setLastTrip(undefined);
    setDestination("");
    setArrival("");
    setDeparture("");
    setAdults(2);
    setBudget("");
    window.requestAnimationFrame(() => input.current?.focus({ preventScroll: true }));
  }
  return (
    <div className="planner-wrap">
      <div className="chat-box">
        <div className="chat-header">
          <div className="agent-icon">
            <Compass size={24} />
          </div>
          <div>
            <strong>Assistente Rotas</strong>
            <output
              className={`chat-mode chat-mode--${mode ?? (status.isError ? "error" : "pending")}`}
            >
              <i aria-hidden="true" />
              {modeText}
            </output>
          </div>
          {step > 0 && (
            <button type="button" className="reset" onClick={reset} disabled={mutation.isPending}>
              <RotateCcw size={15} /> <span>Recomeçar</span>
            </button>
          )}
        </div>
        <div
          className="chat-history"
          ref={history}
          role="log"
          aria-label="Conversa com o assistente"
        >
          {prompts.slice(0, Math.min(step + 1, 4)).map((prompt, i) => (
            <div className="exchange" key={prompt}>
              <div className="bubble agent-bubble">
                {i === 0 && mode === "demo"
                  ? "Oi! Nesta demonstração, você pode planejar uma viagem para um dos destinos abaixo. As faixas de preço são fictícias."
                  : i === 0 && mode === "open"
                    ? "Oi! Posso buscar atrações e montar um roteiro. Você também pode comparar preços de hospedagem aqui. Pra qual cidade vamos?"
                    : prompt}
              </div>
              {answers[i] && <div className="bubble user-bubble">{answers[i]}</div>}
            </div>
          ))}
          {step === 0 && !!mode && (
            <div className="suggestions" aria-label="Sugestões de destino">
              {samples.map((city) => (
                <button type="button" key={city} onClick={() => choose(city)}>
                  <MapPin size={13} /> {city}
                </button>
              ))}
            </div>
          )}
          {status.isError && !mode && (
            <div className="bubble agent-bubble">
              Não consegui verificar quais buscas estão disponíveis.{" "}
              <button
                type="button"
                className="retry"
                disabled={status.isFetching}
                onClick={() => void status.refetch()}
              >
                Tentar novamente
              </button>
            </div>
          )}
          {mutation.isPending && (
            <div className="bubble agent-bubble">
              <LoaderCircle className="spin" size={17} /> Preparando suas sugestões…
            </div>
          )}
          {mutation.data && (
            <div className="bubble agent-bubble">
              Pronto!{" "}
              <a className="retry" href="#seu-plano">
                Ver meu plano
              </a>
            </div>
          )}
          {mutation.isError && (
            <div className="bubble agent-bubble">
              Não consegui concluir a consulta.{" "}
              <button
                className="retry"
                type="button"
                onClick={() => lastTrip && mutation.mutate(lastTrip)}
              >
                Tentar de novo
              </button>
            </div>
          )}
        </div>
        {step < 4 && (
          <form onSubmit={submit} className="chat-form" noValidate>
            <div className="form-line">
              {step === 0 && (
                <input
                  aria-label="Destino"
                  placeholder={
                    mode === "demo"
                      ? "Digite um destino da lista"
                      : "Digite uma cidade, ex.: São Paulo"
                  }
                  disabled={!mode}
                  aria-invalid={!!error}
                  aria-describedby={error ? "planner-form-error" : undefined}
                  maxLength={100}
                  value={destination}
                  onChange={(e) => setDestination(e.currentTarget.value)}
                  ref={(el) => {
                    input.current = el;
                  }}
                />
              )}
              {step === 1 && (
                <div className="date-fields">
                  <label>
                    Chegada
                    <input
                      aria-label="Chegada"
                      type="date"
                      min={nowDate()}
                      value={arrival}
                      onChange={(e) => setArrival(e.currentTarget.value)}
                      ref={(el) => {
                        input.current = el;
                      }}
                    />
                  </label>
                  <label>
                    Saída
                    <input
                      aria-label="Saída"
                      type="date"
                      min={arrival ? tomorrow(arrival) : nowDate()}
                      value={departure}
                      onChange={(e) => setDeparture(e.currentTarget.value)}
                    />
                  </label>
                </div>
              )}
              {step === 2 && (
                <select
                  aria-label="Número de adultos"
                  value={adults}
                  onChange={(e) => setAdults(Number(e.currentTarget.value))}
                  ref={(el) => {
                    input.current = el;
                  }}
                >
                  {[1, 2, 3, 4, 5, 6].map((n) => (
                    <option key={n} value={n}>
                      {n} {n === 1 ? "adulto" : "adultos"}
                    </option>
                  ))}
                </select>
              )}
              {step === 3 && (
                <input
                  aria-label="Orçamento de hospedagem em reais"
                  inputMode="decimal"
                  placeholder="Ex.: 1.500,00"
                  value={budget}
                  maxLength={20}
                  onChange={(e) => setBudget(e.currentTarget.value)}
                  ref={(el) => {
                    input.current = el;
                  }}
                />
              )}
              <button
                className="send"
                disabled={step === 0 && !mode}
                type="submit"
                aria-label={step === 3 ? "Montar roteiro" : "Enviar resposta"}
              >
                <ArrowUp size={20} />
              </button>
            </div>
            {step === 1 && findClimate(destination) && (
              <details className="climate-details planner-climate">
                <summary>Ver melhor época antes de escolher as datas</summary>
                <ClimateGuide destination={destination} arrival={arrival} />
              </details>
            )}
            {step === 3 && (
              <button className="budget-skip" type="button" onClick={() => finish()}>
                Ainda não sei quanto gastar <ArrowRight size={15} />
              </button>
            )}
            {error && (
              <p className="form-error" id="planner-form-error" role="alert">
                {error}
              </p>
            )}
            <div className="chat-foot">
              <span>ETAPA {step + 1} DE 4</span>
              <span aria-hidden="true">
                {[0, 1, 2, 3].map((i) => (
                  <i key={i} className={i <= step ? "active" : ""} />
                ))}
              </span>
            </div>
          </form>
        )}
      </div>
      {mutation.data && (
        <div id="seu-plano" tabIndex={-1} ref={results} aria-label="Resultado do planejamento">
          <TripResult data={mutation.data} quoteAvailable={status.data?.quoteAvailable === true} />
        </div>
      )}
    </div>
  );
}

const tabs = [
  { id: "stays", label: "Hospedagem", icon: BedDouble },
  { id: "budget", label: "Orçamento", icon: Wallet },
  { id: "climate", label: "Melhor época", icon: CloudSun },
  { id: "places", label: "Atrações", icon: Compass },
  { id: "itinerary", label: "Roteiro", icon: Route },
] as const;
function TripResult({ data, quoteAvailable }: { data: Result; quoteAvailable: boolean }) {
  const [tab, setTab] = useState<(typeof tabs)[number]["id"]>("stays");
  const { trip, nights } = data;
  const [budget, setBudget] = useState(trip.budget);
  const [scenarios, setScenarios] = useState<Scenarios>(() => [
    emptyScenario(trip.arrival, "no-car"),
    emptyScenario(trip.arrival, "car"),
  ]);
  const hasBudget = scenarios.some((scenario) => scenarioTotals(scenario).entered > 0);
  return (
    <section className="results" aria-label="Seu plano de viagem">
      <div className="results-head">
        <div>
          <div className="eyebrow">
            <span /> SEU PLANO DE VIAGEM
          </div>
          <h3>{trip.destination}</h3>
        </div>
        <span className="result-mode">
          {data.mode === "demo" ? "Demonstração" : "Pesquisa aberta"}
        </span>
      </div>
      <div className="trip-meta">
        <span>
          <CalendarDays size={16} /> {formatDate(trip.arrival)} – {formatDate(trip.departure)} ·{" "}
          {nights} {nights === 1 ? "noite" : "noites"} · {trip.adults}{" "}
          {trip.adults === 1 ? "adulto" : "adultos"}
        </span>
        <span>
          <Wallet size={16} />{" "}
          {budget === undefined
            ? "Sem teto de hospedagem"
            : `Até ${money.format(budget)} em hospedagem`}
        </span>
      </div>
      {data.resolvedLocation && (
        <p className="source-note">
          <MapPin size={14} className="inline" /> Local encontrado: {data.resolvedLocation}
        </p>
      )}
      {data.mode === "open" && (
        <p className="source-note">
          Localização:{" "}
          <a
            className="retry"
            href="https://www.openstreetmap.org/copyright"
            target="_blank"
            rel="noreferrer"
          >
            © colaboradores do OpenStreetMap
          </a>
          {data.placeSource === "wikipedia" && (
            <>
              {" "}
              · Atrações:{" "}
              <a
                className="retry"
                href="https://pt.wikipedia.org/"
                target="_blank"
                rel="noreferrer"
              >
                Wikipédia
              </a>
            </>
          )}
        </p>
      )}
      {data.notices.map((notice) => (
        <p className="notice" key={notice}>
          {notice}
        </p>
      ))}
      <div className="result-tabs" aria-label="Seções do plano">
        {tabs.map(({ id, label, icon: Icon }) => (
          <button key={id} type="button" aria-pressed={tab === id} onClick={() => setTab(id)}>
            <Icon size={17} /> {label}
          </button>
        ))}
      </div>
      <div hidden={tab !== "stays"} className="result-panel">
        <BudgetEditor budget={budget} onChange={setBudget} />
        {data.mode === "demo" ? (
          <StayCards stays={data.stays} budget={budget} />
        ) : (
          <HotelQuote trip={trip} available={quoteAvailable} budget={budget} />
        )}
        <StudyStays trip={trip} budget={budget} location={data.resolvedLocation} />
      </div>
      {tab === "budget" && (
        <div className="result-panel">
          <ScenarioBudget
            trip={trip}
            nights={nights}
            scenarios={scenarios}
            onChange={(index, edited) =>
              setScenarios(([a, b]) => (index === 0 ? [edited, b] : [a, edited]))
            }
          />
          {hasBudget && (
            <a
              className="stay-action itinerary-download"
              {...itineraryDownload(data, scenarios, true)}
            >
              <Download size={16} aria-hidden="true" /> Baixar orçamento em Markdown
            </a>
          )}
        </div>
      )}
      {tab === "climate" && (
        <div className="result-panel">
          <ClimateGuide
            destination={data.resolvedLocation ?? trip.destination}
            arrival={trip.arrival}
          />
        </div>
      )}
      {tab === "places" && (
        <div className="result-panel">
          {!data.places.length && <p className="source-note">Nenhuma atração para mostrar.</p>}
          {data.places.map((place) => (
            <article className="result-item" key={place.name}>
              <div>
                <h4>{place.name}</h4>
                <p>{place.description}</p>
              </div>
              <a href={place.url} target="_blank" rel="noreferrer">
                {data.placeSource === "wikipedia" ? "Ver na Wikipédia" : "Ver no mapa"}{" "}
                <ExternalLink size={14} />
              </a>
            </article>
          ))}
        </div>
      )}
      {tab === "itinerary" && (
        <div className="result-panel">
          <p className="source-note">
            Sugestão para os primeiros dias. Confira distâncias, horários e ingressos antes de sair.
          </p>
          {data.itinerary.length ? (
            <a className="stay-action itinerary-download" {...itineraryDownload(data, scenarios)}>
              <Download size={16} aria-hidden="true" /> Baixar roteiro em Markdown
            </a>
          ) : (
            <p className="source-note">Sem atrações para montar um roteiro.</p>
          )}
          {data.itinerary.map((day, i) => (
            <article className="itinerary-day" key={i}>
              <span>DIA {i + 1}</span>
              <div>
                <h4>{day.title}</h4>
                <ul>
                  {day.places.map((place) => (
                    <li key={place.name}>
                      <a href={place.url} target="_blank" rel="noreferrer">
                        {place.name} <ExternalLink size={13} />
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            </article>
          ))}
        </div>
      )}
      <a className="text-link result-back" href="#planejador">
        Voltar à conversa <ArrowRight size={15} />
      </a>
    </section>
  );
}
