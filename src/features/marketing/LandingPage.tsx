import "./landing.css";
import { commercialRequestPath, type CommercialCycle } from "./commercialCatalog";
import { useEffect, useState } from "react";
import {
  ArrowDown,
  ArrowRight,
  Church,
  ExternalLink,
  MessageCircle,
  Plus,
} from "lucide-react";
import { Link } from "react-router-dom";
import {
  LandingHeroScreenshots,
  LandingScreenshotShowcase,
  PublicScreenshotsProvider,
} from "./LandingProductScreenshots";
import { useCommercialCatalog } from "./catalog.api";
import { subscriptionHref } from "./offer";
import { PlanPricing } from "./PlanPricing";
import { LANDING_CONTAINER, LANDING_PRIMARY, LANDING_TITLE } from "./landingStyles";

const questions = [
  [
    "Os fiéis precisam instalar um aplicativo?",
    "Não. A programação e as informações públicas podem ser consultadas pelo navegador do celular, tablet ou computador.",
  ],
  [
    "O que a secretaria consegue atualizar?",
    "A programação, os horários de confissão, as igrejas, os endereços, os contatos, os destaques e os canais da paróquia. A disponibilidade de recursos depende do plano e das condições confirmadas na contratação.",
  ],
  ["Como funcionam os valores anuais?", "O equivalente mensal ajuda a comparar. O total destacado é a cobrança anual prevista."],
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
  const [cycle, setCycle] = useState<CommercialCycle>("monthly");
  const freePath = freeAvailable ? "/assinar/gratuito" : commercialRequestPath("free", cycle);
  const freeLabel = freeAvailable ? "Começar gratuitamente" : "Solicitar o Gratuito";
  const contactHref = subscriptionHref("monthly", undefined, "demo");
  const institutionalHref = subscriptionHref("monthly", undefined, "institutional");
  useEffect(() => {
    const previous = document.title;
    document.title = "Paroquial — Agenda e site para paróquias";
    if (window.location.hash === "#planos") document.getElementById("planos")?.scrollIntoView();
    return () => {
      document.title = previous;
    };
  }, []);
  return (
    <PublicScreenshotsProvider>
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
          <section aria-labelledby="apresentacao" className="landing-hero border-b border-line bg-canvas">
            <div className={`${LANDING_CONTAINER} landing-hero-layout grid min-w-0 gap-12`}>
              <div className="landing-hero-copy motion-safe:animate-landing-enter">
                <h1 id="apresentacao" className="m-0 max-w-[21ch] text-balance font-display text-[clamp(2.35rem,5.2vw,4.65rem)] font-semibold leading-[1.08] tracking-[-0.04em]">
                  O site da sua paróquia, da secretaria ao celular
                </h1>
                <p className="mx-auto mb-7 mt-6 max-w-[58ch] text-base leading-7 text-muted md:text-lg md:leading-8">
                  Reúna missas, eventos, igrejas e canais oficiais em uma página com a identidade da sua paróquia. A secretaria atualiza as informações e os fiéis consultam pelo celular.
                </p>
                <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-3">
                  <Link className={LANDING_PRIMARY + " max-sm:w-full"} to={freePath}>
                    {freeLabel} <ArrowRight size={17} aria-hidden="true" />
                  </Link>
                  <a className="inline-flex min-h-12 items-center justify-center gap-2 rounded-lg border border-line bg-surface px-5 text-sm font-bold hover:border-primary hover:text-primary" href="#demonstracao">
                    Ver demonstração <ArrowDown size={18} aria-hidden="true" />
                  </a>
                </div>
              </div>
              <LandingHeroScreenshots />
            </div>
          </section>
          <div className="landing-capabilities"><div className={LANDING_CONTAINER}><span>Programação e celebrações</span><span>Horários de confissão</span><span>Igrejas e capelas</span><span>Canais oficiais</span></div></div>
          <div id="recursos">
            <LandingScreenshotShowcase />
          </div>
          <PlanPricing plans={catalog.plans} freeAvailable={freeAvailable} cycle={cycle} onCycleChange={setCycle} institutionalHref={institutionalHref} />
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
                  Escolha um plano para a sua paróquia
                </h2>
                <p className="mt-5 max-w-[48ch] text-lg leading-8 text-muted">
                  Registre seu interesse ou converse com o atendimento sobre a realidade da sua comunidade.
                </p>
              </div>
              <div className="min-w-0">
                <Link to={freePath} className={LANDING_PRIMARY + " w-full"}>{freeLabel} <ArrowRight size={18} aria-hidden="true" /></Link>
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
                      Solicitar demonstração pelo WhatsApp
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
                      conheça as telas do aplicativo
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
              Agenda e site para paróquias.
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
            <Link className="inline-flex min-h-11 items-center text-sm hover:underline" to="/termos">Termos</Link>
            <Link className="inline-flex min-h-11 items-center text-sm hover:underline" to="/privacidade">Privacidade</Link>
          </div>
        </footer>
      </div>
    </PublicScreenshotsProvider>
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
