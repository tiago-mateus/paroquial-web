import { useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { Check, Link2 } from 'lucide-react';
import type { HomeHeaderConfig, Tenant } from '../../shared/api/tenants';
import { usePublicChurches } from '../../shared/hooks/usePublicChurches';
import { resolveParishCover } from '../../shared/lib/parishCover';
import { buttonClasses } from '../../shared/styles/controls';
import { AppearancePreview } from './AppearancePreview';
import { fieldClassName, labelClassName } from './AdminFormStyles';

type Props = {
  tenantSlug: string;
  tenant: Tenant;
  header: HomeHeaderConfig;
  onChange: (header: HomeHeaderConfig) => void;
  pending: boolean;
  urlError?: string;
  colors: ReactNode;
  previewStyle: CSSProperties;
  colorsInvalid: boolean;
};

const darknessPresets = [
  { label: 'Original', value: 0 },
  { label: 'Suave', value: 25 },
  { label: 'Médio', value: 50 },
  { label: 'Intenso', value: 75 },
] as const;

export function HomeCoverEditor({
  tenantSlug,
  tenant,
  header,
  onChange,
  pending,
  urlError,
  colors,
  previewStyle,
  colorsInvalid,
}: Props) {
  const churches = usePublicChurches(tenantSlug, { retry: false });
  const photos = churches.data?.filter(church => church.urlImg?.trim()) ?? [];
  const fallbackImageUrl = resolveParishCover({ churches: churches.data });
  const imageUrl = header.imageUrl?.trim() || '';
  const source = urlError ? null : imageUrl || fallbackImageUrl;
  const isPhotoSelected = photos.some(photo => photo.urlImg.trim() === imageUrl);
  const [customLinkOpen, setCustomLinkOpen] = useState(Boolean(imageUrl && !isPhotoSelected));
  const showLinkInput = customLinkOpen || Boolean(urlError) || (Boolean(imageUrl) && !isPhotoSelected);
  const coverSectionRef = useRef<HTMLElement>(null);

  const darkness = Math.round((1 - Math.min(1, Math.max(0, header.imageOpacity ?? 1))) * 100);
  const changeDarkness = (value: number) => onChange({ ...header, imageOpacity: 1 - value / 100 });

  const tileClass = (selected: boolean) =>
    `relative shrink-0 snap-start overflow-hidden rounded-xl border text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus disabled:opacity-50 motion-reduce:transition-none ${
      selected ? 'border-primary ring-1 ring-primary/30 bg-selection/40' : 'border-line bg-surface hover:border-primary/40'
    }`;

  return (
    <div className="grid min-w-0 items-start gap-4 @3xl/admin:grid-cols-[minmax(0,1fr)_minmax(0,0.9fr)] @3xl/admin:gap-8">
      <div className="min-w-0 @3xl/admin:col-start-2 @3xl/admin:row-start-1 @3xl/admin:sticky @3xl/admin:top-6">
        <AppearancePreview
          tenantSlug={tenantSlug}
          tenant={tenant}
          header={header}
          source={source}
          previewStyle={previewStyle}
          edit={() => coverSectionRef.current?.scrollIntoView?.({ behavior: 'smooth', block: 'start' })}
        />
      </div>

      <div className="grid min-w-0 gap-4 @3xl/admin:col-start-1 @3xl/admin:row-start-1">
        <section
          aria-labelledby="cover-colors-heading"
          className="grid gap-3 rounded-2xl border border-line bg-surface p-4 sm:p-5"
        >
          <div className="flex items-center justify-between gap-2">
            <h2 id="cover-colors-heading" className="m-0 text-sm font-semibold text-ink">
              Cor do tema
            </h2>
            {colorsInvalid ? (
              <span className="text-xs font-semibold text-danger">Revisar cores</span>
            ) : null}
          </div>
          {colors}
        </section>

        <section
          ref={coverSectionRef}
          aria-labelledby="cover-image-heading"
          className="grid scroll-mt-4 gap-4 rounded-2xl border border-line bg-surface p-4 sm:p-5"
        >
          <div className="grid gap-2.5">
            <h2 id="cover-image-heading" className="m-0 text-sm font-semibold text-ink">
              Imagem de capa
            </h2>

            <div className="flex snap-x snap-mandatory gap-2.5 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden @3xl/admin:flex-wrap @3xl/admin:overflow-visible">
              <button
                type="button"
                disabled={pending}
                aria-label="Usar imagem automática das igrejas"
                aria-pressed={!imageUrl && !customLinkOpen}
                onClick={() => {
                  setCustomLinkOpen(false);
                  onChange({ ...header, imageUrl: '' });
                }}
                className={`${tileClass(!imageUrl && !customLinkOpen)} flex w-32 flex-col`}
              >
                <span className="relative block aspect-[16/10] w-full overflow-hidden bg-primary">
                  {fallbackImageUrl ? (
                    <img src={fallbackImageUrl} alt="" className="h-full w-full object-cover" />
                  ) : null}
                  <span className="absolute bottom-1.5 left-1.5 rounded-md bg-black/55 px-1.5 py-0.5 text-[10px] font-semibold text-white backdrop-blur-xs">
                    Auto
                  </span>
                </span>
                {!imageUrl && !customLinkOpen ? (
                  <span className="absolute right-1.5 top-1.5 grid size-5 place-items-center rounded-full bg-primary text-white">
                    <Check size={12} strokeWidth={3} aria-hidden="true" />
                  </span>
                ) : null}
                <span className="block truncate px-2 py-1.5 text-[11px] font-semibold text-ink">Automática</span>
              </button>

              {photos.map(church => {
                const selected = imageUrl === church.urlImg.trim() && !customLinkOpen;
                return (
                  <button
                    key={church.id}
                    type="button"
                    disabled={pending}
                    aria-pressed={selected}
                    onClick={() => {
                      setCustomLinkOpen(false);
                      onChange({ ...header, imageUrl: church.urlImg.trim() });
                    }}
                    className={`${tileClass(selected)} flex w-32 flex-col`}
                  >
                    <img
                      loading="lazy"
                      src={church.urlImg}
                      alt=""
                      width={240}
                      height={150}
                      className="aspect-[16/10] w-full object-cover"
                    />
                    {selected ? (
                      <span className="absolute right-1.5 top-1.5 grid size-5 place-items-center rounded-full bg-primary text-white">
                        <Check size={12} strokeWidth={3} aria-hidden="true" />
                      </span>
                    ) : null}
                    <span className="block w-full truncate px-2 py-1.5 text-[11px] font-semibold text-ink">
                      {church.nome}
                    </span>
                  </button>
                );
              })}

              <button
                type="button"
                disabled={pending}
                aria-pressed={showLinkInput}
                onClick={() => setCustomLinkOpen(true)}
                className={`${tileClass(showLinkInput)} flex w-32 flex-col`}
              >
                <span className="grid aspect-[16/10] w-full place-items-center bg-canvas text-muted">
                  <Link2 size={20} aria-hidden="true" />
                </span>
                <span className="block truncate px-2 py-1.5 text-[11px] font-semibold text-ink">Colar link</span>
              </button>
            </div>

            {churches.isLoading ? (
              <p role="status" className="m-0 text-xs text-muted">
                Carregando fotos das igrejas…
              </p>
            ) : churches.isError ? (
              <div role="alert" className="flex flex-wrap items-center gap-2 text-xs text-danger">
                <span>Não foi possível carregar as fotos.</span>
                <button
                  type="button"
                  onClick={() => void churches.refetch()}
                  className={`${buttonClasses.ghost.md} min-h-9 px-2.5 text-xs`}
                >
                  Tentar novamente
                </button>
              </div>
            ) : null}

            {showLinkInput ? (
              <div id="cover-link-fields" className="pt-1">
                <label htmlFor="cover-image-url" className={labelClassName}>
                  Link da imagem
                </label>
                <input
                  id="cover-image-url"
                  name="coverImageUrl"
                  type="url"
                  inputMode="url"
                  autoComplete="off"
                  autoCapitalize="off"
                  spellCheck={false}
                  value={header.imageUrl ?? ''}
                  onChange={event => onChange({ ...header, imageUrl: event.target.value })}
                  className={fieldClassName}
                  placeholder="https://site.com/foto.jpg…"
                  disabled={pending}
                  aria-invalid={Boolean(urlError)}
                  aria-describedby={urlError ? 'cover-url-error' : 'cover-url-help'}
                />
                <p id="cover-url-help" className="mb-0 mt-1.5 text-xs leading-5 text-muted">
                  Cole o link direto de uma foto pública, de preferência horizontal.
                </p>
                {urlError ? (
                  <p id="cover-url-error" role="alert" className="m-0 mt-1 text-sm font-semibold text-danger">
                    {urlError}
                  </p>
                ) : null}
              </div>
            ) : null}
          </div>

          <div className="border-t border-line/70 pt-4">
            <h3 id="cover-appearance-heading" className="m-0 mb-2.5 text-sm font-semibold text-ink">
              Escurecimento da foto
            </h3>
            <div role="group" aria-label="Ajustes rápidos de escurecimento" className="grid grid-cols-4 gap-2">
              {darknessPresets.map(preset => {
                const selected = darkness === preset.value;
                return (
                  <button
                    key={preset.value}
                    type="button"
                    disabled={pending || !source}
                    aria-pressed={selected}
                    onClick={() => changeDarkness(preset.value)}
                    className={`${tileClass(selected)} flex flex-col disabled:opacity-45`}
                  >
                    <span className="relative block aspect-[16/10] w-full overflow-hidden bg-primary">
                      {source ? (
                        <img
                          src={source}
                          alt=""
                          className="h-full w-full object-cover"
                          style={{ opacity: 1 - preset.value / 100 }}
                        />
                      ) : null}
                      {selected ? (
                        <span className="absolute right-1 top-1 grid size-4 place-items-center rounded-full bg-primary text-white">
                          <Check size={10} strokeWidth={3} aria-hidden="true" />
                        </span>
                      ) : null}
                    </span>
                    <span className={`block truncate px-1 py-1.5 text-center text-[11px] font-semibold ${selected ? 'text-primary' : 'text-ink'}`}>
                      {preset.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
