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
const editor: Screenshot = {
  src: asset("secretaria-evento"),
  label: "Edição do Terço dos Homens",
  alt: "Painel da secretaria editando o Terço dos Homens, das 18h às 18h40, na Igreja Matriz.",
  width: 768,
  height: 846,
};

const publicAgenda: Screenshot = {
  src: asset("comunidade-agenda"),
  label: "Terço dos Homens na agenda pública",
  alt: "Agenda pública no celular mostrando o Terço dos Homens às 18h na Igreja Matriz.",
  width: 390,
  height: 844,
};

const publishedEvent: Screenshot = {
  src: asset("secretaria-agenda-linha"),
  label: "Compromisso na agenda da secretaria",
  alt: "Linha da agenda da secretaria mostrando o Terço dos Homens das 18h às 18h40.",
  width: 648,
  height: 66,
};

const desktopAgenda: Screenshot = {
  src: asset("agenda-desktop"),
  label: "Agenda pública no computador",
  alt: "Agenda pública com calendário e programação da paróquia no computador.",
  width: 1280,
  height: 900,
};

const parishLinks: Screenshot = {
  src: asset("links-mobile"),
  label: "Canais oficiais da paróquia",
  alt: "Página pública de canais oficiais, com os links de contato da paróquia.",
  width: 390,
  height: 844,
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
  loadOnMount = false,
}: {
  screenshot: Screenshot;
  className?: string;
  eager?: boolean;
  loadOnMount?: boolean;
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
        loading={eager || loadOnMount ? "eager" : "lazy"}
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

export function LandingHeroScreenshots() {
  return <div className="landing-product-stage">
    <div className="landing-product-desktop">
      <div className="landing-browser-bar"><span aria-hidden="true" className="landing-browser-dots"><i /><i /><i /></span><span>Painel da secretaria</span><span className="landing-browser-domain">paroquial</span></div>
      <ScreenshotButton screenshot={editor} eager className="landing-editor-screen" />
    </div>
    <div className="landing-product-mobile"><div className="landing-phone-label">No celular dos fiéis</div><ScreenshotButton screenshot={publicAgenda} loadOnMount /></div>
    <p className="landing-product-caption">Da organização na secretaria à consulta pela comunidade.</p>
  </div>;
}

const tasks = [
  { title: "Publique um horário", description: "Cadastre a atividade, o horário e a igreja. A secretaria pode atualizar esses dados no painel quando a programação mudar.", screenshot: publishedEvent },
  { title: "Consulte a programação", description: "Na agenda pública, a comunidade encontra o horário e o local da celebração pelo navegador.", screenshot: desktopAgenda },
  { title: "Encontre os canais da paróquia", description: "Reúna WhatsApp, redes sociais e outros contatos oficiais no mesmo site.", screenshot: parishLinks },
] as const;

export function LandingScreenshotShowcase() {
  return <section id="demonstracao" aria-labelledby="titulo-demonstracao" className="scroll-mt-4 border-b border-line bg-surface py-14 md:py-20">
    <div className={LANDING_CONTAINER}>
      <div className="mb-8 grid gap-3 md:mb-12 md:grid-cols-[1fr_0.75fr] md:items-end">
        <h2 id="titulo-demonstracao" className={LANDING_TITLE}>Como funciona na prática</h2>
        <p className="m-0 max-w-[38ch] text-base leading-7 text-muted">O cadastro no painel e a consulta no celular fazem parte do mesmo fluxo.</p>
      </div>
      <ol className="landing-feature-grid m-0 grid list-none gap-5 p-0" role="list">
        {tasks.map(({ title, description, screenshot }, index) => (
          <li key={title} id={index === 2 ? "comunidade" : undefined} className="landing-feature-card grid scroll-mt-24 gap-6 rounded-2xl bg-canvas p-6 md:p-8">
            <div className="max-w-[42ch]">
              <h3 className="m-0 font-sans text-xl font-bold leading-tight md:text-2xl">{title}</h3>
              <p className="mb-0 mt-2 text-base leading-7 text-muted">{description}</p>
              {index === 1 ? <Link to={publicParishPath("calendar", "sao-jose") + "?origem=demonstracao"} className="mt-2 inline-flex min-h-11 items-center gap-2 font-bold text-primary underline-offset-4 hover:underline">Abrir agenda de demonstração <ArrowRight size={17} aria-hidden="true" className="shrink-0" /></Link> : null}
            </div>
            <ScreenshotButton screenshot={screenshot} className={index === 2 ? "max-w-[13rem]" : ""} />
          </li>
        ))}
      </ol>
    </div>
  </section>;
}
