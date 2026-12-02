import {
  ArrowDown,
  ArrowRight,
  BedDouble,
  Compass,
  MapPin,
  MessageCircle,
  Route,
  Sparkles,
} from "lucide-react";
import { PreviewMap, SideMap } from "../components/travel/graphics";
import { Planner } from "../components/travel/planner";

const features = [
  {
    title: "Encontre onde ficar",
    text: "Pesquise hospedagem nas fontes e compare os valores com seu orçamento.",
    icon: BedDouble,
  },
  {
    title: "Descubra o que visitar",
    text: "Encontre atrações e veja cada lugar no mapa para se orientar.",
    icon: Compass,
  },
  {
    title: "Organize seu roteiro",
    text: "Transforme os lugares que você encontrou em um plano para os primeiros dias.",
    icon: Route,
  },
];
const questions = [
  [
    "Os preços são reais?",
    "Sem chave, o Rotas abre as fontes de hospedagem e compara os totais que você informa. Com SerpApi configurada, você pode pedir uma cotação para suas datas. A demonstração separada só tem preços fictícios.",
  ],
  [
    "Que destinos posso pesquisar?",
    "Você pode pesquisar destinos no Brasil e no exterior sem chave. As atrações dependem da cobertura das fontes públicas. Para evitar confundir cidades com o mesmo nome, informe também o país.",
  ],
  [
    "O Rotas faz reservas ou busca voos?",
    "Não. O Rotas ajuda a pesquisar hospedagem, encontrar atrações e montar um roteiro. Para reservar, consulte a fonte. A busca de voos não faz parte desta versão.",
  ],
  [
    "Como o orçamento é usado?",
    "O teto é opcional e pode ser definido antes ou depois de ver os preços. Vale para toda a estadia, em reais. O Rotas compara os valores totais anotados por você ou retornados pela fonte de preços, quando configurada. Alimentação, transporte e ingressos ficam de fora.",
  ],
];

function Brand() {
  return (
    <a className="brand" href="#inicio" aria-label="Rotas — início">
      <span>
        <Compass size={19} />
      </span>
      rotas<span className="brand-dot">.</span>
    </a>
  );
}

export default function Index() {
  return (
    <div className="travel-site" id="inicio">
      <header className="site-header">
        <div className="site-width nav-inner">
          <Brand />
          <nav aria-label="Menu principal">
            <a href="#como-funciona">Como funciona</a>
            <a href="#planejador">Planejador</a>
            <a href="#duvidas">Dúvidas</a>
          </nav>
          <a className="btn btn-soft nav-cta" href="#planejador">
            Planejar viagem <ArrowRight size={15} />
          </a>
        </div>
      </header>
      <main>
        <section className="hero" aria-labelledby="hero-title">
          <SideMap side="left" />
          <SideMap side="right" />
          <div className="hero-inner">
            <div className="hero-label">
              <Sparkles size={14} /> SEU ASSISTENTE DE VIAGEM
            </div>
            <h1 id="hero-title">
              Toda viagem começa
              <br />
              <span>com uma boa rota.</span>
            </h1>
            <p>Encontre onde ficar, descubra o que visitar e monte seu roteiro em uma conversa.</p>
            <div className="hero-actions">
              <a className="btn btn-primary" href="#planejador">
                Começar a planejar <ArrowRight size={17} />
              </a>
              <a className="btn btn-outline" href="#como-funciona">
                Como funciona <ArrowDown size={16} />
              </a>
            </div>
            <div className="hero-caption">
              <MapPin size={14} /> Do fim de semana à viagem dos sonhos.
            </div>
          </div>
        </section>
        <section className="overview" id="como-funciona" aria-labelledby="how-title">
          <div className="site-width">
            <div className="intro-block">
              <div>
                <div className="eyebrow">
                  <span /> COMO FUNCIONA
                </div>
                <h2 id="how-title">
                  Menos abas abertas.
                  <br />
                  Mais tempo pra viajar.
                </h2>
                <p>
                  Diga pra onde quer ir, quando e quanto pretende gastar com hospedagem. O Rotas
                  organiza a pesquisa para você decidir o que vale a pena.
                </p>
                <a className="text-link" href="#planejador">
                  Experimentar o planejador <ArrowRight size={16} />
                </a>
              </div>
              <PreviewMap />
            </div>
            <div className="features">
              {features.map(({ title, text, icon: Icon }) => (
                <article key={title}>
                  <span className="feature-icon">
                    <Icon size={22} />
                  </span>
                  <div>
                    <h3>{title}</h3>
                    <p>{text}</p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>
        <section className="planner-section" id="planejador" aria-labelledby="planner-title">
          <div className="section-head">
            <div className="eyebrow">
              <span /> O PLANEJADOR
            </div>
            <h2 id="planner-title">Pra onde vamos?</h2>
            <p>Informe destino, datas e número de adultos. Se ainda não souber quanto gastar, deixe o orçamento para depois.</p>
          </div>
          <Planner />
        </section>
        <section className="faq" id="duvidas" aria-labelledby="faq-title">
          <div className="section-head">
            <div className="eyebrow">
              <span /> TIRE SUAS DÚVIDAS
            </div>
            <h2 id="faq-title">Antes de embarcar</h2>
          </div>
          <div className="faq-list">
            {questions.map(([q, a]) => (
              <details key={q}>
                <summary>
                  {q}
                  <span aria-hidden="true" />
                </summary>
                <p>{a}</p>
              </details>
            ))}
          </div>
        </section>
      </main>
      <footer className="site-footer">
        <div className="site-width">
          <div>
            <Brand />
            <p>Um projeto para planejar viagens em português.</p>
          </div>
          <div className="footer-links">
            <a href="#como-funciona">
              <MessageCircle size={16} /> Como funciona
            </a>
            <a href="#planejador">
              <Route size={16} /> Planejador
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
