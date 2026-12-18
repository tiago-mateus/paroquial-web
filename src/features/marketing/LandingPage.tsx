import "./landing.css";
import { useEffect, useState } from "react";
import {
  ArrowUpRight,
  Church,
  Clock3,
  ExternalLink,
  Menu,
  MessageCircle,
  Play,
  Plus,
  X,
} from "lucide-react";
import { Link } from "react-router-dom";
import { useCommercialCatalog } from "./catalog.api";
import { commercialRequestPath } from "./commercialCatalog";
import { DemoBentoGrid, HeroPhonePreview } from "./LandingShowcase";
import { subscriptionHref } from "./offer";
import { PlanPricing } from "./PlanPricing";
import { publicParishPath } from "../../shared/lib/publicParishRoutes";
import { LANDING_CONTAINER, LANDING_TITLE } from "./landingStyles";

const itaitingaHome = publicParishPath("home", "paroquiaitaitinga");
const itaitingaAgenda = publicParishPath("calendar", "paroquiaitaitinga");

const questions = [
  [
    "Os fiéis precisam instalar um aplicativo?",
    "Não. Tudo abre direto no navegador do celular, tablet ou computador.",
  ],
  [
    "O que a equipe da paróquia consegue atualizar?",
    "Missas, confissões, igrejas e capelas, canais oficiais e destaques de campanhas — em minutos, sem agência ou programador.",
  ],
  [
    "O plano Gratuito é um teste?",
    "Não. É permanente, sem cartão e ideal para colocar a Igreja Matriz no ar hoje mesmo.",
  ],
  [
    "Como funciona a ativação e o plano anual?",
    "Escolha o plano e fale com nossa equipe antes de qualquer cobrança. No anual há economia de até 18% com pagamento único.",
  ],
  [
    "Posso divulgar o dízimo e campanhas de doação?",
    "Sim. Publique o link ou chave Pix oficial da paróquia nos canais sem nenhuma taxa ou intermediário do Paroquial.",
  ],
];

const ANCHOR_IDS = new Set(["demonstracao", "planos", "duvidas", "assinatura"]);

export function LandingPage() {
  const catalog = useCommercialCatalog();
  const freeAvailable = Boolean(catalog.freeSignup);
  const contactHref = subscriptionHref("annual", undefined, "demo");
  const institutionalHref = subscriptionHref("annual", undefined, "institutional");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const previous = document.title;
    document.title = "Paroquial — Comunicação oficial para paróquias";
    const hashId = window.location.hash.replace(/^#/, "");
    if (ANCHOR_IDS.has(hashId)) {
      document.getElementById(hashId)?.scrollIntoView();
    }
    return () => {
      document.title = previous;
    };
  }, []);

  return (
    <div className="landing-theme min-h-dvh overflow-x-clip bg-surface text-ink">
      <a
        href="#conteudo"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-xl focus:bg-[var(--color-accent)] focus:px-5 focus:py-3 focus:font-bold focus:text-[var(--color-accent-ink)]"
      >
        Pular para o conteúdo
      </a>
      <header className="landing-header">
        <div
          className={`${LANDING_CONTAINER} flex min-h-18 items-center justify-between gap-3 md:min-h-20`}
        >
          <Brand light />
          <nav
            aria-label="Navegação principal"
            className="flex items-center gap-2 text-sm font-bold md:gap-7"
          >
            <a
              className="hidden min-h-11 items-center text-white/80 transition-colors duration-150 hover:text-white md:inline-flex"
              href="#demonstracao"
            >
              Demonstração
            </a>
            <a
              className="hidden min-h-11 items-center text-white/80 transition-colors duration-150 hover:text-white md:inline-flex"
              href="#duvidas"
            >
              Dúvidas
            </a>
            <Link
              className="hidden min-h-11 touch-manipulation items-center px-2 text-white/80 transition-colors duration-150 hover:text-white sm:inline-flex md:px-0"
              to="/login"
            >
              Entrar
            </Link>
            <a
              className="landing-nav-cta inline-flex min-h-11 shrink-0 touch-manipulation items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-[var(--color-accent)] px-4 text-[var(--color-accent-ink)] transition-colors duration-150 hover:bg-[#f2c761]"
              href="#planos"
            >
              Ver planos
            </a>
            <button
              type="button"
              aria-expanded={mobileMenuOpen}
              aria-controls="menu-movel"
              aria-label={mobileMenuOpen ? "Fechar menu de navegação" : "Abrir menu de navegação"}
              onClick={() => setMobileMenuOpen((open) => !open)}
              className="inline-flex min-h-11 min-w-11 shrink-0 touch-manipulation items-center justify-center rounded-xl border border-white/20 bg-white/10 text-white transition-colors duration-150 hover:bg-white/20 md:hidden"
            >
              {mobileMenuOpen ? <X size={20} aria-hidden="true" /> : <Menu size={20} aria-hidden="true" />}
            </button>
          </nav>
        </div>
        {mobileMenuOpen ? (
          <div id="menu-movel" className="border-t border-white/10 bg-[var(--color-obsidian-soft)] px-5 py-3 md:hidden">
            <div className="flex flex-wrap gap-2 text-sm font-bold text-white">
              <Link
                to="/login"
                onClick={() => setMobileMenuOpen(false)}
                className="inline-flex min-h-11 items-center rounded-lg px-3 text-[var(--color-accent)] hover:bg-white/10 sm:hidden"
              >
                Entrar no painel
              </Link>
              <a
                href="#demonstracao"
                onClick={() => setMobileMenuOpen(false)}
                className="inline-flex min-h-11 items-center rounded-lg px-3 hover:bg-white/10"
              >
                Demonstração
              </a>
              <a
                href="#duvidas"
                onClick={() => setMobileMenuOpen(false)}
                className="inline-flex min-h-11 items-center rounded-lg px-3 hover:bg-white/10"
              >
                Dúvidas
              </a>
              <a
                href="#assinatura"
                onClick={() => setMobileMenuOpen(false)}
                className="inline-flex min-h-11 items-center rounded-lg px-3 hover:bg-white/10"
              >
                Atendimento
              </a>
            </div>
          </div>
        ) : null}
      </header>
      <main
        id="conteudo"
        tabIndex={-1}
        className="m-0 max-w-none p-0 focus:outline-none"
      >
        <section aria-labelledby="apresentacao" className="landing-hero">
          <img
            src="/marketing/comunidade-paroquial.webp"
            alt=""
            aria-hidden="true"
            width={1600}
            height={900}
            className="landing-hero-backdrop"
          />
          <div className={`${LANDING_CONTAINER} landing-hero-layout`}>
            <div className="landing-hero-copy">
              <p className="mb-4 text-xs font-extrabold uppercase text-[var(--color-accent)]">
                Comunicação oficial para paróquias
              </p>
              <h1 id="apresentacao" className="landing-hero-title">
                Sua paróquia inteira em <em>um só endereço</em>
              </h1>
              <p className="mb-8 mt-5 max-w-[42ch] text-base leading-7 text-pretty text-[var(--color-ivory-muted)] md:text-lg md:leading-8">
                Missas, confissões, capelas e contatos sempre atualizados pela secretaria — direto no navegador, sem aplicativo para os fiéis.
              </p>
              <div className="flex flex-wrap items-center gap-3">
                <Link
                  className="landing-hero-primary"
                  to={freeAvailable ? "/assinar/gratuito" : commercialRequestPath("free", "annual")}
                >
                  {freeAvailable ? "Criar página gratuita" : "Começar no plano gratuito"}{" "}
                  <ArrowUpRight size={18} aria-hidden="true" />
                </Link>
                <Link className="landing-hero-demo" to={itaitingaHome}>
                  Ver uma paróquia funcionando <ArrowUpRight size={17} aria-hidden="true" />
                </Link>
              </div>
              <p className="mb-0 mt-6 text-xs font-medium text-white/60">
                Usado em produção pela Paróquia Santo Antônio de Pádua · Itaitinga, CE
              </p>
            </div>
            <div className="min-w-0">
              <HeroPhonePreview />
            </div>
          </div>
        </section>

        <section
          id="demonstracao"
          aria-labelledby="titulo-demonstracao"
          className="landing-section bg-surface"
        >
          <div className={LANDING_CONTAINER}>
            <div className="grid gap-8 lg:grid-cols-12 lg:items-center">
              <div className="lg:col-span-7">
                <div className="overflow-hidden rounded-2xl border border-line bg-[var(--color-obsidian)] shadow-md">
                  <video
                    className="block aspect-video w-full bg-[var(--color-obsidian)] object-cover"
                    controls
                    playsInline
                    preload="metadata"
                    poster="/marketing/comunidade-paroquial.webp"
                    aria-label="Vídeo de apresentação do Paroquial"
                  >
                    <source src="/marketing/paroquial-horizontal.mp4" type="video/mp4" />
                    <source src="/marketing/paroquial-em-acao.mp4" type="video/mp4" />
                    <a href="/marketing/paroquial-horizontal.mp4">Abrir o vídeo do Paroquial</a>
                  </video>
                </div>
              </div>

              <div className="lg:col-span-5">
                <p className="mb-2 inline-flex items-center gap-1.5 text-xs font-extrabold uppercase text-primary">
                  <Play size={12} aria-hidden="true" />
                  Em 40 segundos
                </p>
                <h2 id="titulo-demonstracao" className={LANDING_TITLE}>
                  Menos mensagens repetidas na secretaria.
                </h2>
                <p className="mb-6 mt-4 text-base leading-7 text-pretty text-muted">
                  Em vez de responder horários soltos no WhatsApp o dia inteiro, a equipe envia um único endereço oficial com toda a vida da paróquia.
                </p>
                <div className="border-t border-line pt-5">
                  <p className="m-0 text-xs font-extrabold uppercase text-muted">
                    Exemplo real em produção
                  </p>
                  <p className="mb-3 mt-1 font-display text-xl font-medium text-ink">
                    Paróquia Santo Antônio · Itaitinga, CE
                  </p>
                  <div className="flex flex-wrap gap-4">
                    <Link to={itaitingaHome} className="landing-story-link">
                      Abrir página inicial <ArrowUpRight size={16} aria-hidden="true" />
                    </Link>
                    <Link to={itaitingaAgenda} className="landing-story-link">
                      Abrir a Agenda de Itaitinga <ArrowUpRight size={16} aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              </div>
            </div>

            <DemoBentoGrid />
          </div>
        </section>

        <PlanPricing plans={catalog.plans} freeAvailable={freeAvailable} institutionalHref={institutionalHref} />

        <section
          id="duvidas"
          aria-labelledby="titulo-duvidas"
          className="scroll-mt-8 bg-surface py-16 md:py-24"
        >
          <div
            className={`${LANDING_CONTAINER} grid gap-8 lg:grid-cols-[0.75fr_1.25fr] lg:gap-16`}
          >
            <div>
              <h2 id="titulo-duvidas" className={LANDING_TITLE}>
                Dúvidas frequentes
              </h2>
              <p className="mb-0 mt-3 max-w-[30ch] text-base leading-7 text-pretty text-muted">
                Respostas diretas sobre implantação, rotina da equipe e planos.
              </p>
            </div>
            <div className="divide-y divide-line border-y border-line">
              {questions.map(([question, answer]) => (
                <details key={question} className="group">
                  <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 py-5 text-base font-bold transition-colors duration-150 hover:text-primary [&::-webkit-details-marker]:hidden md:text-lg">
                    <span>{question}</span>
                    <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-full border border-line bg-surface text-primary transition-colors duration-150 group-open:border-primary group-open:bg-selection">
                      <Plus
                        size={18}
                        className="transition-transform duration-150 group-open:rotate-45 motion-reduce:transition-none"
                        aria-hidden="true"
                      />
                    </span>
                  </summary>
                  <p className="mb-5 mt-0 max-w-[58ch] text-base leading-7 text-pretty text-muted">
                    {freeAvailable && question === "O plano Gratuito é um teste?"
                      ? "Não. O Gratuito é permanente e não exige cartão. Crie a conta, confirme seu e-mail e publique hoje mesmo."
                      : answer}
                  </p>
                </details>
              ))}
            </div>
          </div>
        </section>

        <section
          id="assinatura"
          aria-labelledby="titulo-assinatura"
          className="landing-contact scroll-mt-8 py-16 md:py-24"
        >
          <div
            className={`${LANDING_CONTAINER} grid items-center gap-8 lg:grid-cols-[1.2fr_0.8fr] lg:gap-16`}
          >
            <div>
              <h2
                id="titulo-assinatura"
                className={LANDING_TITLE + " max-w-[16ch] text-[var(--color-ivory)]"}
              >
                Coloque a sua paróquia no ar hoje.
              </h2>
              <p className="mt-4 max-w-[44ch] text-lg leading-8 text-pretty">
                Converse com nossa equipe no WhatsApp para tirar dúvidas e ativar o endereço oficial da sua comunidade.
              </p>
            </div>
            <div className="min-w-0">
              <span id="landing-external-tab-hint" className="sr-only">
                Abre em nova aba
              </span>
              {contactHref ? (
                <a
                  href={contactHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-describedby="landing-external-tab-hint"
                  className="inline-flex min-h-12 w-full touch-manipulation items-center justify-center gap-2 rounded-xl bg-[var(--color-accent)] px-5 py-3.5 text-center text-sm font-extrabold text-[var(--color-accent-ink)] shadow-md transition-colors duration-150 hover:bg-[#f2c761]"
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
              ) : (
                <p
                  role="status"
                  className="mt-4 text-base leading-7 text-[var(--color-ivory-muted)]"
                >
                  O atendimento será disponibilizado em breve. Enquanto isso,{" "}
                  <a href="#demonstracao" className="font-bold text-white underline">
                    explore a paróquia de demonstração
                  </a>
                  .
                </p>
              )}
              <p className="mb-0 mt-3 flex items-center justify-center gap-2 text-xs font-medium text-white/65 lg:justify-start">
                <Clock3 size={14} aria-hidden="true" />
                Atendimento para secretarias, PASCOM e dioceses
              </p>
            </div>
          </div>
        </section>
      </main>
      <footer className="border-t border-white/10 bg-[var(--color-obsidian)] py-8 text-[var(--color-ivory)]">
        <div
          className={`${LANDING_CONTAINER} flex flex-wrap items-center gap-x-8 gap-y-4`}
        >
          <Brand light />
          <p className="text-sm text-white/60 md:flex-1">
            Comunicação oficial para paróquias.
          </p>
          <Link
            className="inline-flex min-h-11 items-center text-sm font-bold text-white/80 hover:text-white"
            to="/login"
          >
            Entrar no painel
          </Link>
          <a
            className="inline-flex min-h-11 items-center text-sm font-bold text-white/80 hover:text-white"
            href="#planos"
          >
            Planos
          </a>
          <Link className="inline-flex min-h-11 items-center text-sm text-white/75 hover:text-white hover:underline" to={freeAvailable ? "/cadastro/termos" : "/termos"}>
            Termos
          </Link>
          <Link className="inline-flex min-h-11 items-center text-sm text-white/75 hover:text-white hover:underline" to={freeAvailable ? "/cadastro/privacidade" : "/privacidade"}>
            Privacidade
          </Link>
        </div>
      </footer>
    </div>
  );
}

function Brand({ light = false }: { light?: boolean }) {
  return (
    <Link
      to="/"
      aria-label="Paroquial, início"
      translate="no"
      className={
        "inline-flex min-h-11 shrink-0 items-center gap-2 text-xl font-extrabold sm:text-2xl " +
        (light ? "text-[var(--color-ivory)]" : "text-ink")
      }
    >
      <Church
        size={26}
        className={light ? "text-[var(--color-accent)]" : "text-primary"}
        aria-hidden="true"
      />
      paroquial.
    </Link>
  );
}
