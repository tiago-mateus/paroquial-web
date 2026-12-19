import { Expand, Monitor, Smartphone, X } from "lucide-react";
import { useLayoutEffect, useRef, useState, type RefObject } from "react";
import type { BannerGradientDirection, BannerGradientStyle, BannerModel, BannerTypography, BannerVisual, PublicHomeBanner } from "../../shared/api/banners";
import { HighlightContent } from "../home/HighlightContent";
import { highlightDefaults, highlightModels, highlightPalettes } from "../home/highlightDesign";
import { IconButton } from '../../shared/components/IconButton';
import { fieldClassName, labelClassName } from "./AdminFormStyles";

const gradientLabels: Record<BannerGradientStyle, string> = {
  soft: "Suave", institutional: "Institucional", intense: "Intenso", cinematic: "Cinematográfico",
  mono: "Monocromático", duotone: "Duotone", transparent: "Transparente sobre fotografia",
};
const directionLabels: Record<BannerGradientDirection, string> = {
  up: "De baixo para cima", down: "De cima para baixo", right: "Da esquerda para a direita",
  left: "Da direita para a esquerda", diagonal: "Diagonal", radial: "Radial",
};
const typographyLabels: Record<BannerTypography, string> = {
  institutional: "Institucional", editorial: "Editorial", contemporary: "Contemporânea", minimal: "Minimalista",
};
const alignmentLabels = { left: "À esquerda", center: "Centralizado", right: "À direita" } as const;
const positionLabels = { top: "Superior", center: "Central", bottom: "Inferior" } as const;
const cropLabels = { cover: "Preencher e recortar", contain: "Enquadrar a imagem inteira" } as const;
const models = Object.entries(highlightModels) as [BannerModel, (typeof highlightModels)[BannerModel]][];

function Select<Option extends string>({ label, value, labels, onChange }: {
  label: string; value: Option; labels: Record<Option, string>; onChange: (value: Option) => void;
}) {
  return <label className={labelClassName}>{label}
    <select value={value} onChange={(event) => onChange(event.target.value as Option)} className={fieldClassName}>
      {Object.entries<string>(labels).map(([key, text]) => <option key={key} value={key}>{text}</option>)}
    </select>
  </label>;
}

function Slider({ label, value, onChange }: { label: string; value: number; onChange: (value: number) => void }) {
  return <label className={labelClassName}>
    <span className="flex justify-between gap-2">{label}<span aria-hidden="true" className="tabular-nums text-muted">{value}%</span></span>
    <input type="range" min={0} max={100} value={value} aria-valuetext={value + "%"}
      onChange={(event) => onChange(event.target.valueAsNumber)} className="block h-11 w-full cursor-pointer focus-visible:outline-2 focus-visible:outline-focus" />
  </label>;
}

const initialVisual: BannerVisual = { version: 1, model: "institutional" };

export function BannerVisualEditor({ visual, image, onChange, legacyColors, simplified = false }: {
  visual?: BannerVisual; image?: string | null; onChange: (visual: BannerVisual | null) => void; legacyColors: React.ReactNode; simplified?: boolean;
}) {
  const active = visual ?? initialVisual;
  const config = highlightDefaults(active);
  const defaultColors = config.colors[0].startsWith("#")
    ? { start: config.colors[1], end: config.colors[0] }
    : { start: "#20584a", end: "#102f29" };
  const colors = active.colors ?? defaultColors;
  function changeGradient(gradient: BannerVisual["gradient"]) {
    onChange({ ...active, gradient: { ...active.gradient, ...gradient } });
  }
  function changeImage(changes: BannerVisual["image"]) {
    onChange({ ...active, image: { ...active.image, ...changes } });
  }
  return <>
    <fieldset className="m-0 min-w-0 border-0 p-0">
      <legend className="mb-2 p-0 text-sm font-semibold">Modelo visual</legend>
      <div className="grid grid-cols-2 gap-2 lg:grid-cols-3">
        {models.map(([model, preset]) => {
          const selected = visual?.model === model;
          return <div key={model}
            className={`relative grid min-w-0 content-start gap-1.5 rounded-xl border p-1.5 transition-colors focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-focus motion-reduce:transition-none ${selected ? "border-primary bg-selection" : "border-line bg-surface hover:bg-selection/40"}`}>
            <div aria-hidden="true" inert className="pointer-events-none flex overflow-hidden rounded-lg">
              <BannerCanvas width={390} banner={{ id: model, titulo: "Festa de Santo Antônio", bgImg: image, visual: { version: 1, model }, link: model === "campaign" ? "https://example.org" : undefined }} />
            </div>
            <button type="button" aria-pressed={selected}
              onClick={() => { if (!selected) onChange({ version: 1, model, palette: visual?.palette, colors: visual?.colors, image: visual?.image }); }}
              className="px-1 text-left text-sm font-semibold leading-tight text-ink outline-none after:absolute after:inset-0 after:rounded-xl">{preset.label}</button>
            <span className="px-1 pb-1 text-xs leading-tight text-muted">{preset.use}</span>
          </div>;
        })}
      </div>
      {visual ? null : <p className="mb-0 mt-2 text-sm text-muted">Escolha um modelo para usar as novas paletas e os ajustes da imagem.</p>}
    </fieldset>
    {visual ? <>
      <fieldset className="m-0 min-w-0 border-0 p-0">
        <legend className="mb-2 p-0 text-sm font-semibold">Paleta</legend>
        <div className="flex flex-wrap gap-2">
          {Object.entries(highlightPalettes).map(([id, palette]) => (
            <button key={id} type="button" aria-pressed={config.palette === id}
              onClick={() => onChange({ ...active, palette: id as keyof typeof highlightPalettes })}
              className={`inline-flex min-h-10 items-center gap-2 rounded-xl border px-3 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus motion-reduce:transition-none ${config.palette === id ? "border-primary bg-selection text-primary" : "border-line bg-surface text-ink hover:bg-selection/45"}`}>
              <span aria-hidden="true" className="flex h-4 w-6 shrink-0 overflow-hidden rounded border border-line">
                {palette.colors.map((color) => <span key={color} className="flex-1" style={{ backgroundColor: color }} />)}
              </span>{palette.label}
            </button>
          ))}
        </div>
      </fieldset>
      {!simplified ? (
        <div className="grid min-w-0 gap-3 sm:grid-cols-2">
          <Select label="Estilo do degradê" value={config.style} labels={gradientLabels} onChange={(style) => changeGradient({ style })} />
          <Select label="Tipografia" value={config.typography} labels={typographyLabels} onChange={(typography) => onChange({ ...active, typography })} />
        </div>
      ) : null}
      <details className="rounded-xl border border-line/80 bg-canvas/40 px-3.5">
        <summary className="min-h-11 cursor-pointer py-3 text-sm font-semibold text-ink focus-visible:outline-2 focus-visible:outline-focus">
          {simplified ? "Ajustes avançados" : "Personalização avançada"}
        </summary>
        <div className="grid min-w-0 gap-4 pb-3">
          {simplified ? (
            <div className="grid min-w-0 gap-3 sm:grid-cols-2">
              <Select label="Estilo do degradê" value={config.style} labels={gradientLabels} onChange={(style) => changeGradient({ style })} />
              <Select label="Tipografia" value={config.typography} labels={typographyLabels} onChange={(typography) => onChange({ ...active, typography })} />
            </div>
          ) : null}
          <div className="grid min-w-0 grid-cols-2 gap-3">
            {(["start", "end"] as const).map((stop) => <label key={stop} className={labelClassName}>
              {stop === "start" ? "Cor inicial" : "Cor final"}
              <input type="color" value={colors[stop]} onChange={(event) => onChange({ ...active, palette: "custom", colors: { ...colors, [stop]: event.target.value } })}
                className="mt-1 block h-11 w-full cursor-pointer rounded-lg border border-control-border bg-surface p-1 focus-visible:outline-2 focus-visible:outline-focus" />
            </label>)}
          </div>
          {active.model !== "minimal" || config.style !== "mono" || image ? <div className="grid min-w-0 gap-3 sm:grid-cols-2">
            <Select label="Direção do degradê" value={config.direction} labels={directionLabels} onChange={(direction) => changeGradient({ direction })} />
            <Slider label="Intensidade do degradê" value={config.intensity} onChange={(intensity) => changeGradient({ intensity })} />
            <Slider label="Posição da transição" value={config.transition} onChange={(transition) => changeGradient({ transition })} />
            {image ? <Slider label="Opacidade sobre a foto" value={config.opacity} onChange={(opacity) => changeGradient({ opacity })} /> : null}
          </div> : null}
          {image ? <fieldset className="m-0 grid min-w-0 gap-3 border-0 p-0 sm:grid-cols-2">
            <legend className="mb-2 p-0 text-sm font-semibold">Enquadramento da foto</legend>
            <Select label="Recorte" value={active.image?.fit ?? "cover"} labels={cropLabels} onChange={(fit) => changeImage({ fit })} />
            <Slider label="Ponto focal horizontal" value={active.image?.x ?? 50} onChange={(x) => changeImage({ x })} />
            <Slider label="Ponto focal vertical" value={active.image?.y ?? 50} onChange={(y) => changeImage({ y })} />
          </fieldset> : null}
          <div className="grid min-w-0 gap-3 sm:grid-cols-2">
            <Select label="Alinhamento do texto" value={config.align} labels={alignmentLabels} onChange={(align) => onChange({ ...active, align })} />
            <Select label="Posição do conteúdo" value={config.position} labels={positionLabels} onChange={(position) => onChange({ ...active, position })} />
          </div>
        </div>
      </details>
      <div className="flex flex-wrap gap-x-4">
        <button type="button" className="min-h-11 text-left text-sm font-semibold text-primary underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-focus"
          onClick={() => onChange({ version: 1, model: active.model })}>Restaurar padrão do modelo</button>
        <button type="button" className="min-h-11 text-left text-sm font-semibold text-muted underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-focus"
          onClick={() => onChange(null)}>Voltar à aparência clássica</button>
      </div>
    </> : legacyColors}
  </>;
}

export function BannerCanvas({ width, banner }: { width: number; banner: PublicHomeBanner }) {
  const frame = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ available: width, height: 208 });
  const scale = Math.min(1, size.available / width);

  useLayoutEffect(() => {
    const viewport = frame.current;
    const content = canvas.current;
    if (!viewport || !content) return;
    const measure = () => {
      const available = viewport.clientWidth;
      const height = content.offsetHeight;
      if (available && height) setSize((current) => current.available === available && current.height === height ? current : { available, height });
    };
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(viewport);
    observer.observe(content);
    return () => observer.disconnect();
  }, []);

  return <div ref={frame} className="w-full min-w-0 overflow-hidden">
    <div className="relative mx-auto" style={{ width: width * scale, height: Math.ceil(size.height * scale) }}>
      <div ref={canvas} className="absolute left-0 top-0 flex origin-top-left flex-col overflow-hidden" style={{ width, transform: "scale(" + scale + ")" }}>
        <HighlightContent banner={banner} variant="compact" />
      </div>
    </div>
  </div>;
}

export function BannerPreview({ banner, titleRef, stickyMobile = false }: { banner: PublicHomeBanner; titleRef: RefObject<HTMLHeadingElement | null>; stickyMobile?: boolean }) {
  const [device, setDevice] = useState<"mobile" | "desktop">("mobile");
  const [withoutPhoto, setWithoutPhoto] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [actualSize, setActualSize] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const width = device === "mobile" ? 350 : 1104;
  useLayoutEffect(() => {
    if (expanded) dialog.current?.showModal();
  }, [expanded]);
  const preview = withoutPhoto ? { ...banner, bgImg: undefined } : banner;
  return <aside aria-labelledby="banner-preview-title" className={stickyMobile
    ? "sticky -top-5 z-10 -mx-4 min-w-0 border-b border-line/80 bg-surface/95 px-4 py-3 backdrop-blur-sm md:static md:top-0 md:mx-0 md:self-start md:rounded-2xl md:border md:bg-canvas md:p-4 md:col-start-2 md:row-start-1"
    : "min-w-0 self-start rounded-2xl border border-line/80 bg-canvas p-3.5 md:sticky md:top-16 md:col-start-2 md:row-start-1 md:row-span-2 md:p-4"
  }>
    <div className={stickyMobile ? "mb-2 flex items-center justify-between gap-2 md:mb-3 md:block" : ""}>
      <h3 ref={titleRef} id="banner-preview-title" tabIndex={-1} className="m-0 scroll-mt-20 font-display text-lg font-medium text-ink">Prévia do destaque</h3>
      <div className={stickyMobile ? "flex flex-wrap gap-1.5 md:mt-2.5" : "mb-3 mt-2.5 flex flex-wrap gap-1.5"} role="group" aria-label="Dispositivo da prévia">
        {([{ id: "mobile", label: "Celular", Icon: Smartphone }, { id: "desktop", label: "Desktop", Icon: Monitor }] as const).map(({ id, label, Icon }) =>
          <button key={id} type="button" aria-pressed={device === id} onClick={() => setDevice(id)}
            className={`inline-flex min-h-9 items-center gap-1.5 rounded-xl border px-2.5 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-focus motion-reduce:transition-none md:min-h-10 md:px-3 md:text-sm ${device === id ? "border-primary bg-selection text-primary" : "border-line bg-surface text-ink hover:bg-selection/45"}`}><Icon size={15} aria-hidden="true" /><span className={stickyMobile ? "sr-only sm:not-sr-only" : ""}>{label}</span></button>)}
      </div>
    </div>
    <div className="overflow-hidden rounded-2xl bg-surface" inert aria-hidden="true">
      <BannerCanvas width={width} banner={preview} />
    </div>
    <div className="flex flex-wrap items-center gap-x-4">
      <button type="button" onClick={() => setExpanded(true)}
        className="mt-2 inline-flex min-h-9 items-center gap-1.5 rounded-lg text-xs font-semibold text-primary focus-visible:outline-2 focus-visible:outline-focus md:min-h-11 md:text-sm">
        <Expand size={15} aria-hidden="true" />Ampliar prévia
      </button>
      {banner.bgImg ? <label className="mt-2 inline-flex min-h-9 cursor-pointer items-center gap-2 text-xs text-muted md:min-h-11 md:text-sm">
        <input type="checkbox" checked={withoutPhoto} onChange={(event) => setWithoutPhoto(event.target.checked)} />Simular sem foto
      </label> : null}
    </div>
    {expanded ? <dialog ref={dialog} aria-modal="true" aria-labelledby="banner-full-preview-title"
      onClose={() => { setExpanded(false); setActualSize(false); }}
      className={`m-auto max-h-[90dvh] w-[calc(100%-2rem)] rounded-2xl border border-line bg-surface p-4 text-ink shadow-xl backdrop:bg-black/45 sm:p-6 ${device === "mobile" ? "max-w-sm" : "max-w-6xl"}`}>
      <div className="mb-3 flex items-center justify-between gap-3">
        <h4 id="banner-full-preview-title" className="m-0 font-display text-xl font-semibold">Prévia {device === "mobile" ? "no celular" : "no desktop"}</h4>
        <IconButton type="button" label="Fechar prévia" icon={X} onClick={() => dialog.current?.close()} />
      </div>
      {device === "desktop" ? <button type="button" aria-pressed={actualSize} onClick={() => setActualSize(value => !value)} className="mb-3 min-h-11 rounded-lg border border-line px-3 text-sm font-semibold text-primary hover:bg-selection focus-visible:outline-2 focus-visible:outline-focus">{actualSize ? "Ajustar à tela" : "Tamanho real"}</button> : null}
      <div role="region" aria-label="Imagem da prévia" tabIndex={actualSize ? 0 : undefined} className="overflow-x-auto rounded-2xl bg-surface focus-visible:outline-2 focus-visible:outline-focus">
        <div inert aria-hidden="true" style={actualSize ? { width } : undefined}>
          <BannerCanvas width={width} banner={preview} />
        </div>
      </div>
    </dialog> : null}
  </aside>;
}
