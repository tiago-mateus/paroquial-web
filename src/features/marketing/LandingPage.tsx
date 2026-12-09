import "./landing.css";
import { useEffect, useState } from "react";
import {
  Church,
  ArrowUpRight,
  CalendarDays,
  ExternalLink,
  Link2,
  MapPin,
  MessageCircle,
  Play,
  Plus,
} from "lucide-react";
import { Link } from "react-router-dom";
import { useCommercialCatalog } from "./catalog.api";
import { subscriptionHref } from "./offer";
import { PlanPricing } from "./PlanPricing";
import { publicParishPath } from "../../shared/lib/publicParishRoutes";
import { LANDING_CONTAINER, LANDING_TITLE } from "./landingStyles";

const itaitingaHome = publicParishPath("home", "paroquiaitaitinga");
const itaitingaAgenda = publicParishPath("calendar", "paroquiaitaitinga");

const questions = [
  [
    "Os fiéis precisam instalar um aplicativo?",
    "Não. A programação e as informações públicas podem ser consultadas pelo navegador do celular, tablet ou computador.",
  ],
  [
    "O que a equipe da paróquia pode atualizar?",
    "A equipe pode atualizar a programação, os horários de confissão, as igrejas e capelas, os contatos e os canais oficiais. A publicação de destaques e os limites de uso variam conforme o plano.",
  ],
  ["Como funcionam os valores anuais?", "O valor indicado na opção anual é o total previsto para um ano. A economia compara esse valor com 12 mensalidades do mesmo plano."],
  ["O Gratuito é um teste?", "A proposta prevê um plano permanente, sem cartão e sem cobrança recorrente. No momento você pode registrar interesse."],
  ["Como registro interesse?", "Escolha um plano e revise os dados. O atendimento confirma a disponibilidade e as condições antes de qualquer contratação."],
  [
    "Como conhecer o Paroquial antes de escolher?",
    "Explore a demonstração nesta página ou peça uma apresentação pelo WhatsApp antes de escolher um plano.",
  ],
  [
    "A assinatura inclui recebimento de doações?",
    "Esta oferta não inclui um sistema de cobrança ou processamento de doações. O Paroquial permite reunir os canais oficiais da paróquia.",
  ],
];

export function LandingPage() {
  const catalog = useCommercialCatalog();
  const freeAvailable = Boolean(catalog.freeSignup);
  const contactHref = subscriptionHref("monthly", undefined, "demo");
  const institutionalHref = subscriptionHref("monthly", undefined, "institutional");
  useEffect(() => {
    const previous = document.title;
    document.title = "Paroquial — Comunicação oficial para paróquias";
    if (window.location.hash === "#planos") document.getElementById("planos")?.scrollIntoView();
    return () => {
      document.title = previous;
    };
  }, []);
  return (
      <div className="landing-theme min-h-dvh overflow-x-clip bg-canvas text-ink">
        <a
          href="#conteudo"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-xl focus:bg-ink focus:px-5 focus:py-3 focus:text-white"
        >
          Pular para o conteúdo
        </a>
        <header className="landing-header border-b border-line bg-canvas">
          <div
            className={`${LANDING_CONTAINER} flex min-h-18 items-center justify-between gap-3 md:min-h-20`}
          >
            <Brand />
            <nav
              aria-label="Navegação principal"
              className="flex items-center gap-3 text-sm font-bold md:gap-7"
            >
              <a
                className="hidden min-h-11 items-center hover:text-primary md:inline-flex"
                href="#demonstracao"
              >
                Demonstração
              </a>
              <a
                className="hidden min-h-11 items-center hover:text-primary md:inline-flex"
                href="#duvidas"
              >
                Dúvidas
              </a>
              <Link
                className="inline-flex min-h-11 items-center hover:text-primary"
                to="/login"
              >
                Entrar
              </Link>
              <a
                className="landing-nav-cta inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-primary px-4 text-white hover:bg-primary-hover"
                href="#planos"
              >
                Ver planos
              </a>
            </nav>
          </div>
        </header>
        <main
          id="conteudo"
          tabIndex={-1}
          className="m-0 max-w-none p-0 focus:outline-none"
        >
          <section aria-labelledby="apresentacao" className="landing-hero">
            <div className={`${LANDING_CONTAINER} landing-hero-layout`}>
              <div className="landing-hero-copy">
                <h1 id="apresentacao" className="landing-hero-title">
                  A agenda, os avisos e os canais da paróquia em um só endereço
                </h1>
                <p className="mb-5 mt-4 max-w-[42ch] text-base leading-7 text-muted md:mb-7 md:mt-5 md:text-lg md:leading-8">
                  A equipe publica horários de missas, avisos e contatos. A comunidade consulta pelo celular, sem instalar aplicativo.
                </p>
                <div className="flex flex-wrap items-center gap-3">
                  {freeAvailable && <Link className="landing-hero-primary" to="/assinar/gratuito">
                    Criar página gratuita <ArrowUpRight size={18} aria-hidden="true" />
                  </Link>}
                  <Link className="landing-hero-demo" to={itaitingaHome}>
                    Ver uma paróquia funcionando <ArrowUpRight size={17} aria-hidden="true" />
                  </Link>
                </div>
              </div>
              <figure className="landing-hero-example m-0 min-w-0">
                <div className="landing-hero-stage">
                  <div className="landing-agenda-device">
                    <img src="/marketing/screenshots/itaitinga-agenda.jpg" width={390} height={590} fetchPriority="high" alt="Tela da Agenda de Itaitinga com o calendário e a programação de 9 de dezembro" />
                  </div>
                  <div className="landing-event-example">
                    <span className="landing-event-icon" aria-hidden="true"><CalendarDays size={20} /></span>
                    <div className="min-w-0">
                      <p className="m-0 text-sm font-bold text-ink">Novenário de Santa Luzia</p>
                      <p className="m-0 mt-1 text-xs leading-5 text-muted"><span className="font-bold tabular-nums text-primary">19h</span> · Parque Santo Antônio</p>
                    </div>
                  </div>
                </div>
                <figcaption className="mt-4 text-sm font-medium text-muted">Paróquia Santo Antônio de Pádua · Itaitinga, CE</figcaption>
              </figure>
            </div>
          </section>
          <section id="demonstracao" aria-labelledby="titulo-demonstracao" className="landing-section bg-surface">
            <div className={LANDING_CONTAINER}>
              <h2 id="titulo-demonstracao" className={LANDING_TITLE}>Do painel ao celular da comunidade</h2>
              <p className="mb-0 mt-4 max-w-[62ch] leading-7 text-muted">Veja um exemplo: a PASCOM cadastra o encontro do Terço dos Homens com horário e local. Quem quer participar consulta a agenda da paróquia pelo celular.</p>
              <div className="landing-demo-steps">
                <figure className="m-0 min-w-0">
                  <img className="landing-demo-capture landing-demo-capture--editor" src="/marketing/screenshots/secretaria-evento.webp" width={768} height={846} loading="lazy" decoding="async" alt="Formulário do Terço dos Homens no painel, com informações do evento, data e horário" />
                  <figcaption className="mt-3 font-bold">A equipe cadastra o evento</figcaption>
                </figure>
                <figure className="m-0 min-w-0">
                  <div className="landing-demo-capture landing-demo-capture--public">
                    <img src="/marketing/screenshots/comunidade-agenda.webp" width={390} height={842} loading="lazy" decoding="async" alt="Terço dos Homens publicado na agenda, às 18h na Igreja Matriz" />
                  </div>
                  <figcaption className="mt-3 font-bold">A comunidade encontra o horário e o local</figcaption>
                </figure>
              </div>
              <div className="mt-6 flex flex-wrap items-start gap-x-7 gap-y-2">
                <Link className="landing-story-link" to={itaitingaAgenda}>
                  Abrir a Agenda de Itaitinga <ArrowUpRight size={17} aria-hidden="true" />
                </Link>
                <LandingFilm />
              </div>
              <h3 className="mb-3 mt-12 font-display text-2xl font-medium">Explore a demonstração</h3>
              <ul className="landing-demo-links m-0 list-none divide-y divide-line border-y border-line p-0">
                {demoDestinations.map(({ icon: Icon, title, description, href, label }) => <li key={title}>
                  <Link className="landing-demo-link" to={href} aria-label={label}>
                    <Icon size={24} className="text-primary" aria-hidden="true" />
                    <span className="min-w-0"><strong className="block text-lg">{title}</strong><span className="block text-sm leading-6 text-muted">{description}</span></span>
                    <ArrowUpRight size={20} className="text-primary" aria-hidden="true" />
                  </Link>
                </li>)}
              </ul>
            </div>
          </section>
          <PlanPricing plans={catalog.plans} freeAvailable={freeAvailable} institutionalHref={institutionalHref} />
          <section
            id="duvidas"
            aria-labelledby="titulo-duvidas"
            className="scroll-mt-8 border-y border-line bg-surface py-16 md:py-24"
          >
            <div
              className={`${LANDING_CONTAINER} grid gap-8 lg:grid-cols-[0.8fr_1.2fr] lg:gap-20`}
            >
              <div>
                <h2
                  id="titulo-duvidas"
                  className={LANDING_TITLE}
                >
                  Dúvidas sobre o Paroquial
                </h2>
              </div>
              <div className="divide-y divide-line border-y border-line">
                {questions.map(([question, answer]) => (
                  <details key={question} className="group">
                    <summary className="flex min-h-16 cursor-pointer list-none items-center justify-between gap-4 py-5 text-base font-bold [&::-webkit-details-marker]:hidden md:text-lg">
                      {question}
                      <Plus
                        size={20}
                        className="shrink-0 transition-transform group-open:rotate-45 motion-reduce:transition-none"
                        aria-hidden="true"
                      />
                    </summary>
                    <p className="mb-5 max-w-[60ch] text-base leading-7 text-muted">
                      {freeAvailable && question === "O Gratuito é um teste?" ? "O Gratuito é permanente e não exige cartão. Crie a conta, confirme seu e-mail e configure a paróquia." : answer}
                    </p>
                  </details>
                ))}
              </div>
            </div>
          </section>
          <section
            id="assinatura"
            aria-labelledby="titulo-assinatura"
            className="landing-contact scroll-mt-8 border-t border-line bg-selection py-14 md:py-20"
          >
            <div
              className={`${LANDING_CONTAINER} grid items-center gap-8 lg:grid-cols-[1.2fr_0.8fr] lg:gap-20`}
            >
              <div>
                <h2
                  id="titulo-assinatura"
                  className={LANDING_TITLE + " max-w-[18ch]"}
                >
                  Vamos conversar sobre a sua paróquia?
                </h2>
                <p className="mt-5 max-w-[48ch] text-lg leading-8 text-muted">
                  Conte ao atendimento o que a sua equipe precisa divulgar e tire dúvidas sobre os planos.
                </p>
              </div>
              <div className="min-w-0">
                {contactHref ? (
                  <>
                    <a
                      href={contactHref}
                      className="mt-3 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-lg border border-control-border bg-surface px-4 py-3 text-center text-sm font-bold text-ink hover:bg-canvas"
                    >
                      <MessageCircle
                        size={20}
                        className="shrink-0"
                        aria-hidden="true"
                      />
                      Conversar sobre a minha paróquia
                      <ExternalLink
                        size={16}
                        className="shrink-0"
                        aria-hidden="true"
                      />
                    </a>
                  </>
                ) : (
                  <p
                    role="status"
                    className="mt-4 text-base leading-7 text-ink"
                  >
                    O atendimento será disponibilizado em breve. Enquanto isso,{" "}
                    <a href="#demonstracao" className="font-bold underline">
                      explore a paróquia de demonstração
                    </a>
                    .
                  </p>
                )}
              </div>
            </div>
          </section>
        </main>
        <footer className="border-t border-line bg-canvas py-8">
          <div
            className={`${LANDING_CONTAINER} flex flex-wrap items-center gap-x-8 gap-y-4`}
          >
            <Brand />
            <p className="text-sm text-muted md:flex-1">
              Comunicação oficial para paróquias.
            </p>
            <Link
              className="inline-flex min-h-11 items-center text-sm font-bold hover:text-primary"
              to="/login"
            >
              Entrar no painel
            </Link>
            <a
              className="inline-flex min-h-11 items-center text-sm font-bold hover:text-primary"
              href="#planos"
            >
              Planos
            </a>
            <Link className="inline-flex min-h-11 items-center text-sm hover:underline" to={freeAvailable ? "/cadastro/termos" : "/termos"}>Termos</Link>
            <Link className="inline-flex min-h-11 items-center text-sm hover:underline" to={freeAvailable ? "/cadastro/privacidade" : "/privacidade"}>Privacidade</Link>
          </div>
        </footer>
      </div>
  );
}

const demoDestinations = [
  { icon: CalendarDays, title: "Agenda", description: "Horários de missas, encontros e celebrações.", href: publicParishPath("calendar", "sao-jose") + "?origem=demonstracao", label: "Abrir agenda de demonstração" },
  { icon: MapPin, title: "Igrejas e capelas", description: "Locais de celebração e como chegar.", href: publicParishPath("churches", "sao-jose"), label: "Abrir mapa de demonstração" },
  { icon: Link2, title: "Canais oficiais", description: "Contatos e redes reunidos em um único endereço.", href: publicParishPath("links", "sao-jose"), label: "Abrir canais de demonstração" },
];

function LandingFilm() {
  const [open, setOpen] = useState(false);
  return (
    <details className="landing-film min-w-0" onToggle={(event) => setOpen(event.currentTarget.open)}>
      <summary className="landing-story-link list-none [&::-webkit-details-marker]:hidden">
        <Play size={16} aria-hidden="true" /> Vídeo do Paroquial <span className="font-medium text-muted">40 s</span>
      </summary>
      {open ? (
        <video className="mt-2 block w-full max-w-72 rounded-xl bg-ink" width={540} height={960} controls playsInline preload="metadata" aria-label="Vídeo de apresentação do Paroquial">
          <source src="/marketing/paroquial-em-acao.mp4" type="video/mp4" />
          <a href="/marketing/paroquial-em-acao.mp4">Abrir o vídeo do Paroquial</a>
        </video>
      ) : null}
    </details>
  );
}

function Brand() {
  return (
    <Link
      to="/"
      aria-label="Paroquial, início"
      className="inline-flex min-h-11 shrink-0 items-center gap-2 text-xl font-extrabold tracking-tight text-ink sm:text-2xl"
    >
      <Church size={27} className="text-primary" aria-hidden="true" />
      paroquial.
    </Link>
  );
}
