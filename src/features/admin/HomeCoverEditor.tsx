import { useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { ArrowLeft, CalendarDays, Check, ChevronRight, ImageIcon, Link2, MessageCircleMore, Palette, RotateCcw, Type } from 'lucide-react';
import { Link } from 'react-router-dom';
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

const modules = [
  { id: 'image', label: 'Imagem de capa', description: 'Foto e escurecimento', icon: ImageIcon },
  { id: 'identity', label: 'Identificação', description: 'Nome e localização', icon: Type },
  { id: 'buttons', label: 'Botões de ação', description: 'Secretaria e confissões', icon: MessageCircleMore },
  { id: 'colors', label: 'Tema e cores', description: 'Paletas e cores personalizadas', icon: Palette },
] as const;

type Module = (typeof modules)[number]['id'];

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
  const [module, setModule] = useState<Module | null>(null);
  const [sourceChoice, setSourceChoice] = useState<'auto' | 'photos' | 'url' | null>(null);
  const sourceMode = sourceChoice ?? (imageUrl ? (photos.some(photo => photo.urlImg.trim() === imageUrl) ? 'photos' : 'url') : 'auto');
  const heading = useRef<HTMLHeadingElement>(null);
  const active = modules.find(item => item.id === module);
  const focusHeading = useRef(false);

  useLayoutEffect(() => {
    if (!focusHeading.current) return;
    focusHeading.current = false;
    heading.current?.focus({ preventScroll: true });
    heading.current?.scrollIntoView?.({ block: 'nearest' });
  }, [module]);

  function navigate(next: Module | null) {
    if (next === module) return;
    focusHeading.current = true;
    setModule(next);
  }

  const darkness = Math.round((1 - Math.min(1, Math.max(0, header.imageOpacity ?? 1))) * 100);
  const scheduleCount = tenant.confessionSchedule?.length ?? 0;
  const changeDarkness = (value: number) => onChange({ ...header, imageOpacity: 1 - value / 100 });
  const edit = (target: 'image' | 'secretary' | 'confessions' | 'identity') => {
    if (target === 'secretary' || target === 'confessions') navigate('buttons');
    else navigate(target);
  };
  const optionClass = (selected: boolean) =>
    `relative min-h-11 rounded-xl border p-3 text-left text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus disabled:opacity-50 motion-reduce:transition-none ${
      selected ? 'border-primary bg-selection/40 text-primary' : 'border-line bg-surface text-ink hover:bg-selection/30'
    }`;

  return (
    <div className="grid min-w-0 items-start gap-5 @3xl/admin:grid-cols-[minmax(0,1fr)_minmax(0,0.9fr)] @3xl/admin:gap-8">
      <div className="min-w-0">
        {active ? (
          <button type="button" className={buttonClasses.ghost.md} onClick={() => navigate(null)}>
            <ArrowLeft size={18} aria-hidden="true" />
            Voltar para Aparência do portal
          </button>
        ) : null}
        <h2 ref={heading} tabIndex={-1} className="mb-2 mt-0 font-display text-2xl">
          {active?.label ?? 'Personalização'}
        </h2>
        {!active ? (
          <div className="divide-y divide-line">
            {modules.map(({ id, label, description, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => navigate(id)}
                className="flex min-h-16 w-full items-center gap-3 rounded-lg px-2 py-2 text-left hover:bg-selection/50 focus-visible:outline-2 focus-visible:outline-focus"
              >
                <Icon size={20} className="shrink-0 text-primary" aria-hidden="true" />
                <span className="min-w-0 flex-1">
                  <strong className="block text-sm">{label}</strong>
                  <span className="block text-sm text-muted">{description}</span>
                </span>
                {(id === 'image' && urlError) || (id === 'colors' && colorsInvalid) ? (
                  <span className="text-xs font-semibold text-danger">Revisar</span>
                ) : null}
                <ChevronRight size={18} className="shrink-0 text-muted" aria-hidden="true" />
              </button>
            ))}
          </div>
        ) : null}

        {module === 'image' ? (
          <div className="mt-4 grid gap-6">
            <section aria-label="Escolha da foto">
              <button
                type="button"
                disabled={pending}
                aria-label="Usar imagem automática das igrejas"
                aria-pressed={sourceMode === 'auto'}
                onClick={() => { onChange({ ...header, imageUrl: '' }); setSourceChoice('auto'); }}
                className={`${optionClass(sourceMode === 'auto')} flex w-full items-center gap-3`}
              >
                <RotateCcw size={19} aria-hidden="true" className="shrink-0" />
                <span className="min-w-0 flex-1">
                  <strong className="block">Usar imagem automática das igrejas</strong>
                  <span className="mt-1 block text-sm text-muted">A foto da matriz tem prioridade. Sem fotos, usamos a cor do tema.</span>
                </span>
                {sourceMode === 'auto' ? <Check size={18} aria-hidden="true" className="shrink-0" /> : null}
              </button>
              <div className="my-2 flex flex-wrap gap-2">
                <button type="button" disabled={pending} aria-pressed={sourceMode === 'photos'} onClick={() => setSourceChoice('photos')} className={optionClass(sourceMode === 'photos')}>
                  Fotos da paróquia
                </button>
                <button type="button" disabled={pending} aria-pressed={sourceMode === 'url'} onClick={() => setSourceChoice('url')} className={optionClass(sourceMode === 'url')}>
                  <Link2 size={16} className="mr-1 inline" aria-hidden="true" />
                  Usar link de imagem
                </button>
              </div>
              {sourceMode === 'photos' ? (
                churches.isLoading ? (
                  <p role="status" className="text-sm text-muted">Carregando imagens…</p>
                ) : churches.isError ? (
                  <div role="alert" className="text-sm text-danger">
                    Não foi possível carregar as fotos.
                    <button type="button" onClick={() => void churches.refetch()} className={`${buttonClasses.ghost.md} mt-2`}>Tentar novamente</button>
                  </div>
                ) : photos.length ? (
                  <div className="grid grid-cols-2 gap-3">
                    {photos.map(church => {
                      const selected = imageUrl === church.urlImg.trim();
                      return (
                        <button
                          key={church.id}
                          type="button"
                          disabled={pending}
                          aria-pressed={selected}
                          onClick={() => { onChange({ ...header, imageUrl: church.urlImg.trim() }); setSourceChoice('photos'); }}
                          className={`${optionClass(selected)} overflow-hidden !p-0`}
                        >
                          <img loading="lazy" src={church.urlImg} alt="" width={320} height={180} className="aspect-video w-full object-cover" />
                          {selected ? (
                            <span className="absolute right-2 top-2 grid size-7 place-items-center rounded-full bg-primary text-white">
                              <Check size={17} aria-hidden="true" />
                            </span>
                          ) : null}
                          <span className="block break-words px-3 py-2 font-semibold">{church.nome}</span>
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-sm leading-6 text-muted">Adicione fotos em Igrejas e capelas ou use um link de imagem.</p>
                )
              ) : null}
              {sourceMode === 'url' || urlError ? (
                <div id="cover-link-fields" className="mt-3">
                  <label htmlFor="cover-image-url" className={labelClassName}>Link da imagem</label>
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
                  <p id="cover-url-help" className="mb-0 mt-2 text-sm leading-6 text-muted">Cole o link direto de uma foto pública, de preferência horizontal.</p>
                  {urlError ? <p id="cover-url-error" role="alert" className="text-sm text-danger">{urlError}</p> : null}
                </div>
              ) : null}
            </section>
            <section aria-labelledby="cover-appearance-heading" className="border-t border-line pt-5">
              <h3 id="cover-appearance-heading" className="mb-1 mt-0 text-sm font-semibold">Legibilidade da capa</h3>
              <p id="cover-opacity-help" className="mb-3 mt-0 text-sm leading-6 text-muted">Escureça a foto para destacar o nome e os botões.</p>
              <div role="group" aria-label="Ajustes rápidos de escurecimento" className="mb-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
                {[{ label: 'Original', value: 0 }, { label: 'Suave', value: 25 }, { label: 'Moderado', value: 50 }, { label: 'Intenso', value: 75 }].map(preset => (
                  <button
                    key={preset.value}
                    type="button"
                    disabled={pending || !source}
                    aria-pressed={darkness === preset.value}
                    onClick={() => changeDarkness(preset.value)}
                    className={`${optionClass(darkness === preset.value)} text-center`}
                  >
                    <span className="block font-semibold">{preset.label}</span>
                    <span className="mt-1 block tabular-nums text-muted">{preset.value}%</span>
                  </button>
                ))}
              </div>
              <label htmlFor="cover-image-opacity" className="flex items-center justify-between gap-4 text-sm font-semibold">
                Escurecer imagem <output htmlFor="cover-image-opacity" className="tabular-nums text-muted">{darkness}%</output>
              </label>
              <input
                id="cover-image-opacity"
                aria-label="Escurecer imagem"
                name="imageDarkening"
                type="range"
                min="0"
                max="100"
                step="1"
                value={darkness}
                aria-valuetext={`${darkness}% de escurecimento`}
                onChange={event => changeDarkness(Number(event.target.value))}
                disabled={pending || !source}
                aria-describedby="cover-opacity-help"
                className="block min-h-11 w-full accent-primary focus-visible:outline-2 focus-visible:outline-focus disabled:opacity-50"
              />
            </section>
          </div>
        ) : module === 'buttons' ? (
          <div className="mt-4 grid gap-4">
            <p className="m-0 text-sm leading-6 text-muted">
              Os botões da capa refletem automaticamente o telefone da secretaria e os horários de confissão cadastrados no painel.
            </p>
            <div className="divide-y divide-line rounded-2xl border border-line bg-surface">
              <div className="flex flex-wrap items-center justify-between gap-3 p-4">
                <div className="flex min-w-0 items-start gap-3">
                  <MessageCircleMore size={19} className="mt-0.5 shrink-0 text-primary" aria-hidden="true" />
                  <div className="min-w-0">
                    <strong className="block text-sm">Secretaria (WhatsApp)</strong>
                    <span className="mt-0.5 block text-sm text-muted">
                      {tenant.telefone?.trim() || 'Telefone não informado'}
                    </span>
                  </div>
                </div>
                <Link to={`/${tenantSlug}/admin/paroquia/dados?field=telefone`} className={buttonClasses.secondary.sm}>
                  Editar em Dados e contato
                </Link>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3 p-4">
                <div className="flex min-w-0 items-start gap-3">
                  <CalendarDays size={19} className="mt-0.5 shrink-0 text-primary" aria-hidden="true" />
                  <div className="min-w-0">
                    <strong className="block text-sm">Confissões</strong>
                    <span className="mt-0.5 block text-sm text-muted">
                      {scheduleCount
                        ? `${scheduleCount} ${scheduleCount === 1 ? 'horário publicado' : 'horários publicados'}`
                        : 'Nenhum horário configurado'}
                    </span>
                  </div>
                </div>
                <Link to={`/${tenantSlug}/admin/calendario/confissoes`} className={buttonClasses.secondary.sm}>
                  Editar em Confissões
                </Link>
              </div>
            </div>
          </div>
        ) : module === 'identity' ? (
          <div className="mt-4">
            <p className="mt-0 text-sm leading-6 text-muted">A capa usa o nome e a localização cadastrados nos dados da paróquia.</p>
            <dl className="my-5 grid gap-4">
              <div>
                <dt className="text-sm text-muted">Nome da paróquia</dt>
                <dd className="m-0 mt-1 break-words font-semibold">{tenant.name}</dd>
              </div>
              <div>
                <dt className="text-sm text-muted">Localização</dt>
                <dd className="m-0 mt-1 break-words font-semibold">{[tenant.cidade, tenant.estado].filter(Boolean).join(' · ') || 'Não informada'}</dd>
              </div>
            </dl>
            <Link to={`/${tenantSlug}/admin/paroquia/dados`} className={buttonClasses.secondary.md}>Editar dados da paróquia</Link>
          </div>
        ) : module === 'colors' ? colors : null}

        {active ? (
          <button type="button" className={`${buttonClasses.secondary.md} mt-5`} onClick={() => navigate(null)}>
            Concluir edição
          </button>
        ) : null}
      </div>
      <AppearancePreview
        tenantSlug={tenantSlug}
        tenant={tenant}
        header={header}
        source={source}
        previewStyle={previewStyle}
        contextualOnlyOnDesktop={module === 'buttons'}
        edit={edit}
      />
    </div>
  );
}
