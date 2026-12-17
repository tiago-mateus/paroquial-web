import { AlertCircle, Check, Church, HousePlus, UsersRound, ChevronDown, MapPin } from "lucide-react";
import { useEffect, useRef, type Dispatch, type RefObject, type SetStateAction } from "react";
import type { PublicChurch, UpsertChurchRequest } from "../../shared/api/churches";
import { normalizeChurchSearch } from "../churches/churches.utils";
import { ChurchLocationPicker, type ChurchLocation } from "./ChurchLocationPicker";
import { fieldClassName, labelClassName } from "./AdminFormStyles";
import { churchTypeLabel } from "./churchRegistration.utils";

export type ChurchRegistrationStep = "details" | "location";
type Props = {
  step: ChurchRegistrationStep;
  form: UpsertChurchRequest;
  setForm: Dispatch<SetStateAction<UpsertChurchRequest>>;
  center: ChurchLocation;
  centerZoom: number;
  searchNear?: ChurchLocation;
  churches: PublicChurch[];
  nameRef: RefObject<HTMLInputElement | null>;
  onLocationChange: (location: ChurchLocation) => void;
  onOpenExisting: (church: PublicChurch) => void;
};
const types = [
  { value: "matriz", label: "Matriz", icon: Church },
  { value: "capela", label: "Capela", icon: HousePlus },
  { value: "comunidade", label: "Comunidade", icon: UsersRound },
];

export function ChurchRegistrationForm({ step, form, setForm, center, centerZoom, searchNear, churches, nameRef, onLocationChange, onOpenExisting }: Props) {
  const locationRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (step === "details") nameRef.current?.focus();
    else locationRef.current?.querySelector<HTMLElement>('input[type="search"], textarea')?.focus();
  }, [nameRef, step]);
  const normalizedName = normalizeChurchSearch(form.nome);
  const matches = normalizedName ? churches.filter(church => normalizeChurchSearch(church.nome) === normalizedName) : [];
  return <div className="grid gap-5 md:gap-6">
    <ol aria-label="Etapas do cadastro" className="m-0 flex list-none items-center gap-2 p-0 sm:gap-4">
      {[{ id: "details", label: "Identificação" }, { id: "location", label: "Localização" }].map(({ id, label }, index) => {
        const complete = id === "details" && step === "location";
        return <li key={id} aria-current={step === id ? "step" : undefined}
          className={`flex min-w-0 items-center gap-2 text-sm font-semibold sm:gap-3 ${complete || step === id ? "text-primary" : "text-muted"} ${index === 0 ? "flex-1 after:h-px after:flex-1 after:content-['']" : ""} ${complete ? "after:bg-primary/50" : "after:bg-line"}`}>
          <span aria-hidden="true" className={`grid size-7 shrink-0 place-items-center rounded-full text-xs sm:size-8 ${step === id ? "bg-primary text-white" : "bg-selection text-primary"}`}>
            {complete ? <Check size={16} /> : index + 1}
          </span>
          {label}
          {complete ? <span className="sr-only">Concluída</span> : null}
        </li>;
      })}
    </ol>
    {step === "details" ? <div className="church-registration-step grid gap-5">
      <label className={labelClassName}>Nome<input ref={nameRef} required value={form.nome} onChange={event => setForm(current => ({ ...current, nome: event.target.value }))} autoComplete="organization" placeholder="Nome usado pela comunidade" aria-describedby={matches.length ? "church-duplicate-name" : undefined} className={fieldClassName} /></label>
      {matches.length ? <div className="rounded-xl bg-accent/20 px-3 py-2 text-sm text-accent-ink">
        <p id="church-duplicate-name" role="status" className="m-0 flex items-center gap-2"><AlertCircle size={17} className="shrink-0" aria-hidden="true" />{matches.length === 1 ? "Já existe um local com esse nome." : "Já existem locais com esse nome."}</p>
        <ul className="m-0 list-none divide-y divide-line p-0">
          {matches.map(church => <li key={church.id} className="flex flex-wrap items-center justify-between gap-x-3 py-1">
            <span className="min-w-0 break-words">{church.nome}{church.endereco ? ` · ${church.endereco}` : ""}</span>
            <button type="button" onClick={() => onOpenExisting(church)} aria-label={`Ver cadastro existente de ${church.nome}${church.endereco ? `, ${church.endereco}` : ""}`} className="min-h-11 rounded-lg px-2 font-semibold text-primary hover:bg-selection focus-visible:outline-2 focus-visible:outline-focus">Ver cadastro existente</button>
          </li>)}
        </ul>
      </div> : null}
      <fieldset className="m-0 min-w-0 border-0 p-0"><legend className="mb-2 text-sm font-semibold">Tipo de local</legend><div className="grid grid-cols-3 gap-2">
        {types.map(({ value, label, icon: Icon }) => <label key={value} className="relative min-w-0 cursor-pointer">
          <input type="radio" name="church-type" value={value} checked={form.tipo === value} onChange={() => setForm(current => ({ ...current, tipo: value }))} className="peer sr-only" />
          <span className="flex min-h-20 flex-col items-center justify-center gap-2 rounded-xl border border-line px-1 py-3 text-center text-xs font-semibold text-ink transition-colors hover:bg-selection/50 peer-checked:border-primary peer-checked:bg-selection peer-checked:text-primary peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-focus sm:text-sm motion-reduce:transition-none">
            <Icon size={23} className="text-primary" aria-hidden="true" />{label}
          </span>
          <span className="pointer-events-none absolute right-1.5 top-1.5 hidden size-4 place-items-center rounded-full bg-primary text-white peer-checked:grid sm:right-2 sm:top-2" aria-hidden="true"><Check size={11} strokeWidth={3} /></span>
        </label>)}
      </div></fieldset>
      <p className="m-0 text-sm text-muted">Foto e telefone são opcionais e podem ser adicionados depois.</p>
    </div> : null}
    <div ref={locationRef} hidden={step !== "location"} className="church-registration-step">
      <div className="mb-5 flex items-center justify-between gap-3 rounded-xl bg-canvas px-3 py-2"><div className="min-w-0"><p className="m-0 break-words text-sm font-semibold">{form.nome}</p><p className="m-0 mt-0.5 text-xs text-muted">{types.find(type => type.value === form.tipo)?.label}</p></div></div>
      <ChurchLocationPicker registration placeLabel={churchTypeLabel(form.tipo)} active={step === "location"} location={{ latitude: form.latitude, longitude: form.longitude }} center={center} centerZoom={centerZoom} searchNear={searchNear} address={form.endereco} onLocationChange={onLocationChange} onAddressChange={endereco => setForm(current => ({ ...current, endereco }))} />
      <details className="group mt-4 border-t border-line pt-2 text-sm text-muted"><summary className="flex min-h-11 cursor-pointer items-center gap-2 py-3 font-medium"><MapPin size={15} aria-hidden="true" /><span className="min-w-0 flex-1">Informar coordenadas manualmente</span><ChevronDown size={16} aria-hidden="true" className="shrink-0 group-open:rotate-180" /></summary><div className="grid gap-3 pb-2 sm:grid-cols-2">{(["latitude", "longitude"] as const).map(key => <label key={key} className={labelClassName}>{key === "latitude" ? "Latitude" : "Longitude"}<input type="number" min={key === "latitude" ? -90 : -180} max={key === "latitude" ? 90 : 180} step="any" value={form[key] === 0 ? "" : form[key]} onChange={event => setForm(current => ({ ...current, [key]: Number(event.target.value) }))} className={fieldClassName} /></label>)}</div></details>
    </div>
  </div>;
}
