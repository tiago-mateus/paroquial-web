import { publicParishPath } from "../../shared/lib/publicParishRoutes";
import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { ArrowRight, Maximize2, X } from "lucide-react";
import { Link } from "react-router-dom";
import { LANDING_CONTAINER, LANDING_TITLE } from "./landingStyles";

const asset = (name: string) =>
  `${import.meta.env.BASE_URL}marketing/screenshots/${name}.webp`;
type Screenshot = {
  src: string;
  label: string;
  alt: string;
  width: number;
  height: number;
};
const highlightEditor: Screenshot = {
  src: asset("pascom-destaques"),
  label: "Edição do destaque Festa do Padroeiro",
  alt: "Painel editando o título e a mensagem da Festa do Padroeiro, com prévia para celular.",
  width: 1260,
  height: 820,
};

const parishHome: Screenshot = {
  src: asset("pascom-inicio"),
  label: "Início da página pública no celular",
  alt: "Página inicial da paróquia com sua identidade, atalhos e programação.",
  width: 390,
  height: 780,
};

const desktopAgenda: Screenshot = {
  src: asset("pascom-agenda"),
  label: "Agenda pública no computador",
  alt: "Agenda pública com calendário e programação da paróquia no computador.",
  width: 1100,
  height: 740,
};

const parishLinks: Screenshot = {
  src: asset("pascom-links"),
  label: "Canais oficiais da paróquia",
  alt: "Página pública de canais oficiais, com os links de contato da paróquia.",
  width: 390,
  height: 780,
};

const publicHighlight: Screenshot = {
  src: asset("pascom-festa"),
  label: "Festa do Padroeiro na página pública",
  alt: "Destaque Festa do Padroeiro com a programação especial e um link Saiba mais.",
  width: 350,
  height: 134,
};

const ScreenshotContext = createContext<(screenshot: Screenshot) => void>(
  () => {},
);

export function PublicScreenshotsProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [active, setActive] = useState<Screenshot>();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const openerRef = useRef<HTMLElement | null>(null);
  const openScreenshot = (screenshot: Screenshot) => {
    openerRef.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    setActive(screenshot);
  };
  useEffect(() => {
    const dialog = dialogRef.current;
    if (active && dialog && !dialog.open) dialog.showModal();
  }, [active]);
  const close = () => dialogRef.current?.close();

  return (
    <ScreenshotContext.Provider value={openScreenshot}>
      {children}
      <dialog
        ref={dialogRef}
        aria-labelledby="captura-ampliada-titulo"
        onClose={() => {
          setActive(undefined);
          openerRef.current?.focus({ preventScroll: true });
        }}
        onClick={(event) => {
          if (event.target === event.currentTarget) close();
        }}
        className="landing-theme fixed inset-0 m-auto max-h-[calc(100dvh-2rem)] w-[min(1100px,calc(100%-2rem))] max-w-none overflow-auto rounded-2xl border-0 bg-surface p-0 text-ink shadow-2xl backdrop:bg-ink/80"
      >
        {active && (
          <>
            <div className="sticky top-0 z-10 flex items-center justify-between gap-4 border-b border-line bg-surface px-4 py-2 sm:px-6">
              <div>
                <h2
                  id="captura-ampliada-titulo"
                  className="text-base font-extrabold"
                >
                  {active.label}
                </h2>
                <p className="text-sm text-muted">
                  Tela real do ambiente de demonstração.
                </p>
              </div>
              <button
                type="button"
                onClick={close}
                autoFocus
                aria-label="Fechar captura ampliada"
                className="grid size-11 shrink-0 place-items-center rounded-xl text-ink hover:bg-selection"
              >
                <X size={22} aria-hidden="true" />
              </button>
            </div>
            <div className="flex justify-center bg-selection/25 p-3 sm:p-5">
              <img
                src={active.src}
                alt={active.alt}
                width={active.width}
                height={active.height}
                className="h-auto max-h-[calc(100dvh-8rem)] w-auto max-w-full object-contain"
              />
            </div>
          </>
        )}
      </dialog>
    </ScreenshotContext.Provider>
  );
}

function ScreenshotButton({
  screenshot,
  className = "",
  eager = false,
}: {
  screenshot: Screenshot;
  className?: string;
  eager?: boolean;
}) {
  const open = useContext(ScreenshotContext);
  return (
    <button
      type="button"
      onClick={() => open(screenshot)}
      aria-label={`Ampliar captura real: ${screenshot.label}`}
      className={`group/screen relative block min-h-11 w-full overflow-hidden rounded-lg border border-line bg-surface text-left outline-offset-4 focus-visible:outline-2 focus-visible:outline-focus hover:border-primary motion-safe:transition-colors ${className}`}
    >
      <img
        src={screenshot.src}
        alt={screenshot.alt}
        width={screenshot.width}
        height={screenshot.height}
        loading={eager ? "eager" : "lazy"}
        fetchPriority={eager ? "high" : "auto"}
        decoding="async"
        draggable={false}
        className="block h-auto w-full select-none"
      />
      <span
        className="absolute bottom-2 right-2 grid size-8 place-items-center rounded-md bg-ink text-white motion-safe:transition-colors group-hover/screen:bg-primary sm:size-9"
        aria-hidden="true"
      >
        <Maximize2 size={17} />
      </span>
    </button>
  );
}

export function LandingHeroScreenshot() {
  return <figure className="landing-hero-image m-0">
    <ScreenshotButton screenshot={parishHome} eager />
    <figcaption className="mt-3 text-sm text-muted">Página pública no celular</figcaption>
  </figure>;
}

export function LandingScreenshotShowcase() {
  return <>
    <section id="demonstracao" aria-labelledby="titulo-demonstracao" className="landing-section border-b border-line bg-surface">
      <div className={LANDING_CONTAINER}>
        <div className="mb-8 max-w-[45rem] md:mb-10">
          <h2 id="titulo-demonstracao" className={LANDING_TITLE}>Os fiéis encontram a programação e os canais oficiais</h2>
          <p className="mb-0 mt-4 leading-7 text-muted">Compartilhe o endereço da paróquia na bio ou nos grupos. Ali, a comunidade consulta a programação, confere horários e locais e encontra os contatos oficiais.</p>
        </div>
        <div className="landing-public-examples">
          <figure className="m-0 min-w-0">
            <ScreenshotButton screenshot={desktopAgenda} />
            <figcaption className="mt-4">
              <h3 className="m-0 font-display text-2xl">Horários e locais das celebrações</h3>
              <Link to={publicParishPath("calendar", "sao-jose") + "?origem=demonstracao"} className="inline-flex min-h-11 items-center gap-2 font-bold text-primary underline-offset-4 hover:underline">
                Abrir agenda de demonstração <ArrowRight size={17} aria-hidden="true" />
              </Link>
            </figcaption>
          </figure>
          <figure id="comunidade" className="m-0 min-w-0 scroll-mt-24">
            <ScreenshotButton screenshot={parishLinks} />
            <figcaption className="mt-4"><h3 className="m-0 font-display text-2xl">Contatos e redes da paróquia</h3></figcaption>
          </figure>
        </div>
      </div>
    </section>
    <section aria-labelledby="titulo-painel" className="landing-section border-b border-line">
      <div className={LANDING_CONTAINER + " landing-panel-layout"}>
        <div>
          <h2 id="titulo-painel" className={LANDING_TITLE}>A PASCOM atualiza. A comunidade consulta.</h2>
          <p className="mb-5 mt-4 max-w-[48ch] leading-7 text-muted">Divulgue uma festa nos Destaques, atualize o horário de uma celebração na Agenda e mantenha os contatos oficiais em dia.</p>
          <p className="m-0 max-w-[48ch] leading-7 text-muted">A secretaria também pode usar o painel para manter essas informações atualizadas.</p>
        </div>
        <div className="grid min-w-0 gap-5">
          <figure className="m-0 min-w-0">
            <ScreenshotButton screenshot={highlightEditor} />
            <figcaption className="mt-3 text-sm text-muted">Festa do Padroeiro no editor de Destaques</figcaption>
          </figure>
          <figure className="m-0 w-full max-w-[350px]">
            <ScreenshotButton screenshot={publicHighlight} />
            <figcaption className="mt-3 text-sm text-muted">O mesmo aviso na página pública</figcaption>
          </figure>
        </div>
      </div>
    </section>
  </>;
}
