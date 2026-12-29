import "./landing.css";
import { useEffect, useRef, useState } from "react";
import {
  ArrowUpRight,
  CalendarDays,
  Check,
  Church,
  Clock3,
  ExternalLink,
  Menu,
  MapPin,
  MessageCircle,
  Play,
  Plus,
  UsersRound,
  X,
} from "lucide-react";
import { Link } from "react-router-dom";
import { useCommercialCatalog } from "./catalog.api";
import { DemoBentoGrid, HeroPhonePreview } from "./LandingShowcase";
import { subscriptionHref } from "./offer";
import { PlanPricing } from "./PlanPricing";
import { ParishRoutineSection } from "./ParishRoutineSection";
import { useLandingScrollReveal } from "./useLandingScrollReveal";
import { LANDING_CONTAINER, LANDING_TITLE } from "./landingStyles";
import { trackProductEvent } from "../../shared/lib/productAnalytics";
import { demoParishPath, illustrativeDemo } from "./demoParish";

const itaitingaHome = demoParishPath("home");

const questions = [
  [
    "Preciso saber programação para utilizar o Paroquial?",
    "Não. A secretaria e a PASCOM podem atualizar os horários, locais e contatos em um painel próprio, pelo celular ou computador.",
  ],
  [
    "Já temos WhatsApp e Instagram. Podemos continuar utilizando?",
    "Sim. Compartilhe o endereço do site nos grupos, na bio do Instagram e nos demais canais oficiais da paróquia.",
  ],
  [
    "Preciso cadastrar cada missa toda semana?",
    "Não. A agenda permite cadastrar celebrações recorrentes e atualizar a programação quando necessário.",
  ],
  [
    "Quem pode manter o site atualizado?",
    "A pessoa responsável pelo painel da paróquia pode atualizar as informações da comunidade. Combine a rotina de atualização com a secretaria e a PASCOM.",
  ],
  [
    "Qual plano atende minha paróquia?",
    "O Gratuito atende a Igreja Matriz. Se precisar incluir capelas, mais eventos ou campanhas em destaque, compare os recursos dos planos Essencial e Pro.",
  ],
  [
    "Posso mudar de plano depois?",
    "Sim. Você pode começar pelo Gratuito e contratar um plano pago pelo painel quando precisar de mais recursos.",
  ],
  [
    "Posso receber ajuda para começar?",
    "O plano Pro inclui implantação assistida. Se tiver dúvidas sobre os planos e a publicação, fale com a equipe pelos canais de atendimento disponíveis.",
  ],
  [
    "Os fiéis precisam instalar um aplicativo?",
    "Não. Tudo abre direto no navegador do celular, tablet ou computador.",
  ],
  [
    "O que a equipe da paróquia consegue atualizar?",
    "Missas, confissões, igrejas e capelas, links oficiais e destaques da página inicial — tudo pelo painel, sem depender de terceiros.",
  ],
  [
    "O plano Gratuito é um teste?",
    "Não. É gratuito de verdade, sem cartão, para manter a Igreja Matriz publicada com tranquilidade.",
  ],
  [
    "Como funciona a ativação e o pagamento?",
    "O plano Gratuito dispensa cartão. Para incluir capelas ou publicar destaques, compare os planos Essencial e Pro e escolha entre pagamento mensal e anual.",
  ],
  [
    "Posso divulgar o dízimo e campanhas de doação?",
    "Sim. Basta incluir o link ou chave Pix oficial da paróquia nos seus links, sem taxas ou intermediários.",
  ],
];

const ANCHOR_IDS = new Set(["demonstracao", "planos", "duvidas", "assinatura"]);

export function LandingPage() {
  const catalog = useCommercialCatalog();
  const freeAvailable = catalog.freeAvailable;
  const contactHref = subscriptionHref("annual", undefined, "demo");
  const institutionalHref = subscriptionHref("annual", undefined, "institutional");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const mobileMenuToggleRef = useRef<HTMLButtonElement>(null);
  const heroRef = useRef<HTMLElement>(null);
  const videoElRef = useRef<HTMLVideoElement>(null);
  const videoCardRef = useRef<HTMLDivElement>(null);
  const [videoStarted, setVideoStarted] = useState(false);
  const [videoInView, setVideoInView] = useState(false);
  useEffect(() => {
    const node = videoCardRef.current;
    if (!node || typeof IntersectionObserver === "undefined") {
      setVideoInView(true);
      return;
    }
    const observer = new IntersectionObserver(
      entries => {
        if (entries.some(entry => entry.isIntersecting)) {
          setVideoInView(true);
          observer.disconnect();
        }
      },
      { threshold: 0.2 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  const benefitsRef = useRef<HTMLElement>(null);
  const proofRef = useRef<HTMLElement>(null);
  useLandingScrollReveal(benefitsRef);
  useLandingScrollReveal(proofRef);
  const pricingRef = useRef<HTMLDivElement>(null);
  const contactRef = useRef<HTMLElement>(null);
  const [showMobileCta, setShowMobileCta] = useState(false);
  const viewed = useRef(false);

  useEffect(() => {
    if (!viewed.current) {
      viewed.current = true;
      trackProductEvent("landing_viewed", { variant: "parish_site" }, { onceKey: "landing" });
    }
    if (typeof IntersectionObserver === "undefined") return;
    const hero = heroRef.current;
    const pricing = pricingRef.current;
    const contact = contactRef.current;
    const update = new IntersectionObserver(() => {
      if (!hero || !pricing || !contact) return;
      const inViewport = (element: HTMLElement) => {
        const rect = element.getBoundingClientRect();
        return rect.bottom > 0 && rect.top < window.innerHeight;
      };
      setShowMobileCta(hero.getBoundingClientRect().bottom <= 64 && !inViewport(pricing) && !inViewport(contact));
    });
    for (const element of [hero, pricing, contact]) {
      if (element) update.observe(element);
    }
    const sectionObserver = new IntersectionObserver(
      entries => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const section = (entry.target as HTMLElement).dataset.trackSection;
          if (section) {
            trackProductEvent("landing_section_viewed", { section }, { onceKey: section });
          }
        }
      },
      { threshold: 0.2 },
    );
    const trackedSections = document.querySelectorAll<HTMLElement>("[data-track-section]");
    trackedSections.forEach(node => sectionObserver.observe(node));
    return () => {
      update.disconnect();
      sectionObserver.disconnect();
    };
  }, []);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setMobileMenuOpen(false);
        mobileMenuToggleRef.current?.focus();
      }
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [mobileMenuOpen]);

  useEffect(() => {
    const previous = document.title;
    document.title = "Paroquial — Site oficial e agenda de missas para paróquias";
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
          className={`${LANDING_CONTAINER} flex min-h-16 items-center justify-between gap-3 md:min-h-18`}
        >
          <Brand />
          <nav
            aria-label="Navegação principal"
            className="flex items-center gap-2 text-sm font-semibold md:gap-6"
          >
            <a
              className="hidden min-h-11 touch-manipulation items-center text-muted transition-colors duration-150 hover:text-ink md:inline-flex"
              href="#demonstracao"
            >
              Demonstração
            </a>
            <a
              className="hidden min-h-11 touch-manipulation items-center text-muted transition-colors duration-150 hover:text-ink md:inline-flex"
              href="#duvidas"
            >
              Dúvidas
            </a>
            <Link
              className="inline-flex min-h-10 shrink-0 touch-manipulation items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-line bg-surface px-4 text-ink transition-colors duration-150 hover:border-primary/40 hover:text-primary"
              to="/login"
            >
              Entrar
            </Link>
            <a className="landing-nav-cta hidden min-h-10 touch-manipulation items-center rounded-xl bg-primary px-4 font-bold text-white transition-colors duration-150 hover:bg-primary-hover md:inline-flex" href="#planos">
              Ver planos
            </a>
            <button
              ref={mobileMenuToggleRef}
              type="button"
              aria-expanded={mobileMenuOpen}
              aria-controls="menu-movel"
              aria-label={mobileMenuOpen ? "Fechar menu de navegação" : "Abrir menu de navegação"}
              onClick={() => setMobileMenuOpen((open) => !open)}
              className="inline-flex min-h-10 min-w-10 shrink-0 touch-manipulation items-center justify-center rounded-xl border border-line bg-surface text-ink transition-colors duration-150 hover:border-primary/40 md:hidden"
            >
              {mobileMenuOpen ? <X size={19} aria-hidden="true" /> : <Menu size={19} aria-hidden="true" />}
            </button>
          </nav>
        </div>
        {mobileMenuOpen ? (
          <div id="menu-movel" className="border-t border-line bg-surface px-5 py-3 md:hidden">
            <div className="flex flex-wrap gap-2 text-sm font-semibold text-ink">
              <Link
                to="/login"
                onClick={() => setMobileMenuOpen(false)}
                className="inline-flex min-h-10 items-center rounded-lg px-3 text-primary hover:bg-selection sm:hidden"
              >
                Entrar no painel
              </Link>
              <a
                href="#planos"
                onClick={() => setMobileMenuOpen(false)}
                className="inline-flex min-h-10 items-center rounded-lg px-3 hover:bg-selection"
              >
                Planos
              </a>
              <a
                href="#demonstracao"
                onClick={() => setMobileMenuOpen(false)}
                className="inline-flex min-h-10 items-center rounded-lg px-3 hover:bg-selection"
              >
                Demonstração
              </a>
              <a
                href="#duvidas"
                onClick={() => setMobileMenuOpen(false)}
                className="inline-flex min-h-10 items-center rounded-lg px-3 hover:bg-selection"
              >
                Dúvidas
              </a>
              <a
                href="#assinatura"
                onClick={() => setMobileMenuOpen(false)}
                className="inline-flex min-h-10 items-center rounded-lg px-3 hover:bg-selection"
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
        <section ref={heroRef} data-track-section="hero" aria-labelledby="apresentacao" className="landing-hero">
          <div className={`${LANDING_CONTAINER} landing-hero-layout`}>
            <div className="landing-hero-copy">
              <h1 id="apresentacao" className="landing-hero-title">
                O site oficial da sua paróquia, <em>mais perto de cada fiel.</em>
              </h1>
              <p className="mb-5 mt-4 max-w-[40ch] text-base leading-7 text-pretty text-muted md:text-lg md:leading-7">
                Para a secretaria e a PASCOM manterem missas, confissões, igrejas e avisos sempre atualizados em um único endereço oficial.
              </p>
              <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
                <StartSite freeAvailable={freeAvailable} placement="hero" />
                <Link className="landing-hero-demo" to={itaitingaHome} onClick={() => trackProductEvent("landing_demo_opened", { placement: "hero" })}>
                  Ver uma paróquia funcionando <ArrowUpRight size={16} aria-hidden="true" />
                </Link>
              </div>
              <ul className="mt-4 flex list-none flex-wrap gap-x-4 gap-y-1.5 p-0 text-sm text-muted">
                {['Grátis para a Igreja Matriz • sem cartão', 'Sem precisar saber programação'].map(text => <li key={text} className="flex items-center gap-1.5"><Check size={16} className="shrink-0 text-primary" aria-hidden="true" />{text}</li>)}
              </ul>
            </div>
            <div className="min-w-0">
              <HeroPhonePreview />
            </div>
          </div>
        </section>

        <section ref={proofRef} data-track-section="proof" aria-label="Paróquia de demonstração" className="border-b border-line bg-selection py-4">
          <div className={`${LANDING_CONTAINER} landing-reveal landing-hero-proof flex flex-wrap items-center justify-between gap-3`}>
            <div className="flex items-center gap-3">
              <Church size={26} className="shrink-0 text-primary" aria-hidden="true" />
              <div><p className="m-0 font-bold">Paróquia Santo Antônio de Pádua</p><p className="m-0 text-sm text-muted">Itaitinga, CE · {illustrativeDemo ? "Exemplo interativo com dados demonstrativos" : "Conheça o site em funcionamento"}</p></div>
            </div>
            <Link className="landing-story-link" to={itaitingaHome} onClick={() => trackProductEvent("landing_demo_opened", { placement: "proof" })}>{illustrativeDemo ? "Explorar demonstração" : "Visitar o site"} <ArrowUpRight size={16} aria-hidden="true" /></Link>
          </div>
        </section>

        <section data-track-section="como_funciona" aria-labelledby="como-funciona" className="border-b border-line bg-surface py-8 md:py-12">
          <div className={LANDING_CONTAINER}>
            <div className="mb-5">
              <p className="mb-1 text-xs font-extrabold uppercase text-primary">Como funciona</p>
              <h2 id="como-funciona" className="m-0 font-display text-2xl font-medium tracking-tight text-ink sm:text-3xl">
                Sua paróquia no ar em 3 passos
              </h2>
            </div>
            <ol className="m-0 grid list-none gap-3 p-0 md:grid-cols-3 md:gap-5">
              {[
                ["01", "Crie sua conta", "Comece grátis com a Igreja Matriz, sem cartão de crédito."],
                ["02", "Cadastre o essencial", "Adicione horários de missas, contato da secretaria e endereço."],
                ["03", "Confirme e publique", "Verifique o e-mail e compartilhe o link no WhatsApp e Instagram."],
              ].map(([num, title, text]) => (
                <li key={num} className="flex items-start gap-3 rounded-xl border border-line bg-canvas/50 p-3.5 md:block md:p-4">
                  <span className="shrink-0 text-xs font-extrabold tabular-nums text-primary">{num}</span>
                  <div>
                    <h3 className="m-0 font-display text-lg font-medium text-ink md:mt-1.5 md:text-xl">{title}</h3>
                    <p className="mb-0 mt-1 text-sm leading-5 text-muted md:leading-6">{text}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section
          id="demonstracao"
          data-track-section="demonstracao"
          aria-labelledby="titulo-demonstracao"
          className="landing-section bg-surface"
        >
          <div className={LANDING_CONTAINER}>
            <div className="grid gap-8 lg:grid-cols-12 lg:items-center">
              <div className="lg:col-span-7">
                <div
                  ref={videoCardRef}
                  className={`relative overflow-hidden rounded-2xl border border-line bg-[var(--color-obsidian)] shadow-md transition-all duration-700 ease-out motion-reduce:translate-y-0 motion-reduce:scale-100 motion-reduce:opacity-100 motion-reduce:transition-none ${
                    videoInView ? "translate-y-0 scale-100 opacity-100" : "translate-y-6 scale-[0.98] opacity-0"
                  }`}
                >
                  <video
                    ref={videoElRef}
                    className="block aspect-video w-full bg-[var(--color-obsidian)] object-cover"
                    controls={videoStarted}
                    playsInline
                    preload="none"
                    onPlay={() => {
                      setVideoStarted(true);
                      trackProductEvent("landing_video_played", {});
                    }}
                    poster="/marketing/screenshots/itaitinga-inicio-desktop.png"
                    aria-label="Vídeo de apresentação do Paroquial"
                    aria-describedby="video-demonstracao-descricao"
                  >
                    <source src="/marketing/paroquial-horizontal.mp4" type="video/mp4" />
                    <source src="/marketing/paroquial-em-acao.mp4" type="video/mp4" />
                    <a href="/marketing/paroquial-horizontal.mp4">Abrir o vídeo do Paroquial</a>
                  </video>
                  {!videoStarted && (
                    <button
                      type="button"
                      onClick={() => {
                        setVideoStarted(true);
                        void videoElRef.current?.play();
                      }}
                      aria-label="Reproduzir vídeo de apresentação do Paroquial"
                      className="group absolute inset-0 flex cursor-pointer flex-col items-center justify-between overflow-hidden border-0 bg-ink px-4 py-4 text-center text-white sm:p-7"
                    >
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 bg-[radial-gradient(rgba(255,255,255,0.07)_1px,transparent_1px)] bg-[length:22px_22px] opacity-60"
                      />
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute -right-16 -top-16 size-72 rounded-full bg-primary/45 blur-3xl"
                      />
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute -bottom-24 -left-16 size-72 rounded-full bg-accent/20 blur-3xl"
                      />

                      <span className="relative flex w-full items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-white/75">
                          <Church size={15} aria-hidden="true" className="text-accent" />
                          paroquial.
                        </span>
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-white/85 backdrop-blur-sm">
                          <Play size={10} fill="currentColor" aria-hidden="true" />
                          40 seg
                        </span>
                      </span>

                      <span className="relative flex flex-col items-center gap-2.5 sm:gap-4">
                        <span className="inline-flex size-14 items-center justify-center rounded-full bg-accent text-accent-ink shadow-xl ring-6 ring-accent/20 transition-all duration-200 group-hover:scale-110 group-hover:ring-accent/30 sm:size-18 sm:ring-8 motion-reduce:transition-none">
                          <Play size={22} fill="currentColor" className="ml-0.5 sm:size-6" aria-hidden="true" />
                        </span>
                        <span className="flex flex-col items-center gap-1">
                          <span className="font-display text-lg font-medium tracking-tight text-white sm:text-3xl">
                            Veja o Paroquial em ação
                          </span>
                          <span className="hidden text-xs text-white/70 sm:inline sm:text-sm">
                            Clique para assistir à demonstração guiada
                          </span>
                        </span>
                      </span>

                      <span className="relative flex flex-nowrap items-center justify-center gap-1.5 text-[10px] font-medium text-white/80 sm:gap-2 sm:text-xs">
                        {["Site público", "Agenda", "Painel"].map(item => (
                          <span
                            key={item}
                            className="whitespace-nowrap rounded-full border border-white/15 bg-white/[0.08] px-2.5 py-0.5 backdrop-blur-sm"
                          >
                            {item}
                          </span>
                        ))}
                      </span>
                    </button>
                  )}
                  <p id="video-demonstracao-descricao" className="sr-only">
                    Demonstração em 40 segundos da página pública da paróquia, agenda de missas, mapa de comunidades e painel administrativo.
                  </p>
                </div>
              </div>

              <div className="lg:col-span-5">
                <p className="mb-2 inline-flex items-center gap-1.5 text-xs font-extrabold uppercase text-primary">
                  <Play size={12} aria-hidden="true" />
                  Em 40 segundos
                </p>
                <h2 id="titulo-demonstracao" className={LANDING_TITLE}>
                  Mudou o horário da missa? O link continua o mesmo.
                </h2>
                <p className="mb-6 mt-4 text-base leading-7 text-pretty text-muted">
                  Compartilhe a página nos grupos de WhatsApp e na bio do Instagram. Quando a programação mudar, basta atualizar a agenda no painel.
                </p>
                <div className="border-t border-line pt-5">
                  <p className="m-0 text-sm text-muted">
                    Conheça a página da{" "}
                    <strong className="font-semibold text-ink">Paróquia Santo Antônio · Itaitinga, CE</strong>.
                  </p>
                  <div className="mt-3">
                    <Link to={itaitingaHome} className="landing-story-link" onClick={() => trackProductEvent("landing_demo_opened", { placement: "video" })}>
                      Explorar paróquia de exemplo <ArrowUpRight size={16} aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              </div>
            </div>

            <DemoBentoGrid />
            <div className="mt-7 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-line bg-selection p-5 md:p-7">
              <p className="m-0 font-display text-2xl text-ink">Imagine sua paróquia assim, acessível em um só link.</p>
              <StartSite freeAvailable={freeAvailable} placement="demonstration" />
            </div>
          </div>
        </section>

        <div ref={pricingRef} data-track-section="planos"><PlanPricing plans={catalog.plans} freeAvailable={freeAvailable} institutionalHref={institutionalHref} /></div>

        <section ref={benefitsRef} data-track-section="beneficios" aria-labelledby="beneficios" className="landing-section border-b border-line bg-[var(--color-canvas)]">
          <div className={LANDING_CONTAINER}>
            <h2 id="beneficios" className={LANDING_TITLE}>Uma solução para toda a comunidade paroquial</h2>
            <div className="mt-6 grid gap-3 md:grid-cols-3 md:gap-5">
              {[
                { kind: 'calendar', icon: CalendarDays, title: 'Para a secretaria', text: 'Organize missas, confissões e contatos em um só painel e facilite o atendimento aos fiéis.' },
                { kind: 'community', icon: UsersRound, title: 'Para a PASCOM', text: 'Compartilhe avisos e canais oficiais. Nos planos pagos, divulgue festas e campanhas em destaque.' },
                { kind: 'location', icon: MapPin, title: 'Para os fiéis', text: 'Encontre celebrações, locais e informações oficiais diretamente pelo celular, sem instalar aplicativo.' },
              ].map(({ kind, icon: Icon, title, text }) => (
                <article key={title} data-benefit={kind} className="landing-reveal landing-benefit rounded-2xl border border-line bg-surface p-5 transition-[border-color,box-shadow,translate] duration-200 hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-sm">
                  <span className="landing-benefit-icon inline-flex size-12 items-center justify-center rounded-xl bg-selection text-primary"><Icon size={26} aria-hidden="true" /></span>
                  <h3 className="mb-2 mt-3 font-display text-2xl text-ink">{title}</h3>
                  <p className="m-0 text-sm leading-6 text-muted">{text}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <div data-track-section="rotina"><ParishRoutineSection /></div>

        <section
          id="duvidas"
          data-track-section="duvidas"
          aria-labelledby="titulo-duvidas"
          className="landing-section scroll-mt-8 bg-surface"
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
                  <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 py-3 text-base font-bold transition-colors duration-150 hover:text-primary [&::-webkit-details-marker]:hidden md:py-5 md:text-lg">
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
          ref={contactRef}
          id="assinatura"
          data-track-section="final"
          aria-labelledby="titulo-assinatura"
          className="landing-contact scroll-mt-8 py-16 md:py-24"
        >
          <div
            className={`${LANDING_CONTAINER} grid items-center gap-8 lg:grid-cols-[1.2fr_0.8fr] lg:gap-16`}
          >
            <div>
              <h2
                id="titulo-assinatura"
                className={LANDING_TITLE + " max-w-[18ch] text-white"}
              >
                Pronto para colocar sua paróquia no ar?
              </h2>
              <p className="mt-4 max-w-[44ch] text-base leading-7 text-pretty md:text-lg md:leading-8">
                Comece grátis com a Igreja Matriz ou converse com a equipe se a sua paróquia tiver várias capelas.
              </p>
            </div>
            <div className="min-w-0">
              <StartSite freeAvailable={freeAvailable} placement="final" className="mb-3 w-full" />
              <span id="landing-external-tab-hint" className="sr-only">
                Abre em nova aba
              </span>
              {contactHref ? (
                <a
                  href={contactHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-describedby="landing-external-tab-hint"
                  className="landing-hero-demo w-full"
                  onClick={() => trackProductEvent("landing_contact_clicked", { placement: "final" })}
                >
                  <MessageCircle
                    size={20}
                    className="shrink-0"
                    aria-hidden="true"
                  />
                  Conversar no WhatsApp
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
      <footer className="border-t border-line bg-[var(--color-canvas)] py-8 text-ink">
        <div
          className={`${LANDING_CONTAINER} flex flex-wrap items-center gap-x-8 gap-y-4`}
        >
          <Brand />
          <p className="text-sm text-muted md:flex-1">
            Comunicação oficial para paróquias.
          </p>
          <Link
            className="inline-flex min-h-11 items-center text-sm font-semibold text-ink hover:text-primary"
            to="/login"
          >
            Entrar no painel
          </Link>
          <a
            className="inline-flex min-h-11 items-center text-sm font-semibold text-ink hover:text-primary"
            href="#planos"
          >
            Planos
          </a>
          <Link className="inline-flex min-h-11 items-center text-sm text-muted hover:text-primary hover:underline" to={freeAvailable ? "/cadastro/termos" : "/termos"}>
            Termos
          </Link>
          <Link className="inline-flex min-h-11 items-center text-sm text-muted hover:text-primary hover:underline" to={freeAvailable ? "/cadastro/privacidade" : "/privacidade"}>
            Privacidade
          </Link>
        </div>
      </footer>
      {showMobileCta && !mobileMenuOpen && (
        <div className="landing-mobile-action md:hidden">
          <StartSite freeAvailable={freeAvailable} placement="mobile_sticky" />
          {freeAvailable && (
            <a className="landing-mobile-plans" href="#planos">
              Ver planos
            </a>
          )}
        </div>
      )}
    </div>
  );
}

function StartSite({ freeAvailable, placement, className = "" }: { freeAvailable: boolean; placement: string; className?: string }) {
  const ref = useRef<HTMLAnchorElement>(null);
  useEffect(() => {
    const node = ref.current;
    if (!node || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      entries => {
        if (entries.some(entry => entry.isIntersecting)) {
          trackProductEvent("landing_cta_viewed", { placement, plan: "free" }, { onceKey: placement });
          observer.disconnect();
        }
      },
      { threshold: 0.5 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [placement]);
  const onClick = () => trackProductEvent("landing_cta_clicked", { placement, plan: "free" });
  const classes = `landing-hero-primary ${className}`;
  return freeAvailable ? (
    <Link ref={ref} className={classes} to="/assinar/gratuito" onClick={onClick}>Criar site oficial gratuito <ArrowUpRight size={17} aria-hidden="true" /></Link>
  ) : (
    <a ref={ref} className={classes} href="#planos" onClick={onClick}>Ver planos e começar grátis <ArrowUpRight size={17} aria-hidden="true" /></a>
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
