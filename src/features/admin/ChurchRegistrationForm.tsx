import { AlertCircle, Check, Church, Building2, Users, ChevronDown, MapPin } from "lucide-react";
import { useEffect, useRef, type Dispatch, type RefObject, type SetStateAction } from "react";
import { hasValidChurchCoordinates, type PublicChurch, type UpsertChurchRequest } from "../../shared/api/churches";
import { normalizeChurchSearch } from "../churches/churches.utils";
import { ChurchLocationPicker, type ChurchLocation } from "./ChurchLocationPicker";
import { fieldClassName, labelClassName } from "./AdminFormStyles";

export type ChurchRegistrationStep = "details" | "location";
type Props = {
  step: ChurchRegistrationStep;
  onStepChange: (step: ChurchRegistrationStep) => void;
  form: UpsertChurchRequest;
  setForm: Dispatch<SetStateAction<UpsertChurchRequest>>;
  center: ChurchLocation;
  centerZoom: number;
  searchNear?: ChurchLocation;
  churches: PublicChurch[];
  nameRef: RefObject<HTMLInputElement | null>;
  onLocationChange: (location: ChurchLocation) => void;
};
const types = [
  { value: "matriz", label: "Matriz", icon: Church },
  { value: "capela", label: "Capela", icon: Building2 },
  { value: "comunidade", label: "Comunidade", icon: Users },
];

export function ChurchRegistrationForm({ step, onStepChange, form, setForm, center, centerZoom, searchNear, churches, nameRef, onLocationChange }: Props) {
  const locationRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (step === "details") nameRef.current?.focus();
    else locationRef.current?.querySelector<HTMLInputElement>('input[type="search"]')?.focus();
  }, [nameRef, step]);
  const duplicate = form.nome.trim() ? churches.find(church => normalizeChurchSearch(church.nome) === normalizeChurchSearch(form.nome.trim())) : undefined;
  const locationValid = hasValidChurchCoordinates(form);
  return <div className="grid gap-6">
    <ol aria-label="Etapas do cadastro" className="m-0 grid list-none grid-cols-2 gap-3 border-b border-line p-0 pb-5">
      {[{ id: "details", label: "Identificação" }, { id: "location", label: "Localização" }].map(({ id, label }, index) => <li key={id} aria-current={step === id ? "step" : undefined} className={`flex items-center gap-2 text-sm font-semibold ${step === id || (id === "details" && step === "location") ? "text-primary" : "text-muted"}`}>
        <span className={`grid size-8 shrink-0 place-items-center rounded-full ${step === id ? "bg-primary text-white" : "bg-selection text-primary"}`}>{id === "details" && step === "location" ? <Check size={16} aria-hidden="true" /> : index + 1}</span>{label}
      </li>)}
    </ol>
    {step === "details" ? <div className="grid gap-5">
      <div><h3 className="m-0 text-lg font-bold">Qual local você quer cadastrar?</h3><p className="mb-0 mt-1 text-sm leading-6 text-muted">Comece pelo nome. Depois, vamos localizar no mapa.</p></div>
      <div><label className={labelClassName}>Nome<input ref={nameRef} required value={form.nome} onChange={event => setForm(current => ({ ...current, nome: event.target.value }))} autoComplete="organization" placeholder="Ex.: Capela Nossa Senhora de Fátima" aria-describedby={duplicate ? "church-duplicate-name" : "church-name-hint"} className={fieldClassName} /></label><p id="church-name-hint" className="mb-0 mt-1.5 text-sm text-muted">Use o nome pelo qual a comunidade conhece este local.</p></div>
      {duplicate ? <p id="church-duplicate-name" role="status" className="m-0 flex items-start gap-2 rounded-xl bg-accent/20 p-3 text-sm leading-5 text-accent-ink"><AlertCircle size={17} className="mt-0.5 shrink-0" aria-hidden="true" /><span>Já existe um local chamado “{duplicate.nome}”. Confira se é o mesmo antes de cadastrar.</span></p> : null}
      <fieldset className="m-0 min-w-0 border-0 p-0"><legend className="mb-2 text-sm font-semibold">Tipo de local</legend><div className="grid grid-cols-3 gap-2">
        {types.map(({ value, label, icon: Icon }) => <label key={value} className="relative min-w-0 cursor-pointer"><input type="radio" name="church-type" value={value} checked={form.tipo === value} onChange={() => setForm(current => ({ ...current, tipo: value }))} className="peer sr-only" /><span className="flex min-h-24 flex-col items-center justify-center gap-2 rounded-xl border border-line px-1 py-3 text-xs font-semibold text-muted transition-colors peer-checked:border-primary peer-checked:bg-selection peer-checked:text-primary peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-focus sm:text-sm motion-reduce:transition-none"><Icon size={23} aria-hidden="true" />{label}</span></label>)}
      </div></fieldset>
      <p className="m-0 border-t border-line pt-4 text-sm leading-6 text-muted">Foto e telefone podem ser adicionados depois, na edição.</p>
    </div> : null}
    <div ref={locationRef} hidden={step !== "location"}>
      <div className="mb-5 flex items-center justify-between gap-3 rounded-xl bg-canvas px-3 py-2"><div className="min-w-0"><p className="m-0 break-words text-sm font-semibold">{form.nome}</p><p className="m-0 mt-0.5 text-xs text-muted">{types.find(type => type.value === form.tipo)?.label}</p></div><button type="button" onClick={() => onStepChange("details")} className="min-h-11 shrink-0 rounded-lg px-3 text-sm font-semibold text-primary hover:bg-selection">Alterar dados</button></div>
      <ChurchLocationPicker active={step === "location"} location={{ latitude: form.latitude, longitude: form.longitude }} center={center} centerZoom={centerZoom} searchNear={searchNear} address={form.endereco} onLocationChange={onLocationChange} onAddressChange={endereco => setForm(current => ({ ...current, endereco }))} />
      <details className="group mt-4 border-t border-line pt-2 text-sm text-muted"><summary className="flex min-h-11 cursor-pointer items-center gap-2 py-3 font-medium"><MapPin size={15} aria-hidden="true" /><span className="min-w-0 flex-1">Informar coordenadas manualmente</span><ChevronDown size={16} aria-hidden="true" className="shrink-0 group-open:rotate-180" /></summary><div className="grid gap-3 pb-2 sm:grid-cols-2">{(["latitude", "longitude"] as const).map(key => <label key={key} className={labelClassName}>{key === "latitude" ? "Latitude" : "Longitude"}<input type="number" min={key === "latitude" ? -90 : -180} max={key === "latitude" ? 90 : 180} step="any" value={form[key] === 0 ? "" : form[key]} onChange={event => setForm(current => ({ ...current, [key]: Number(event.target.value) }))} className={fieldClassName} /></label>)}</div></details>
      {step === "location" ? <p role="status" className={`mb-0 mt-3 text-sm leading-6 ${locationValid ? "text-success" : "text-muted"}`}>{locationValid ? "Tudo pronto. Confira o endereço e cadastre a igreja." : "Escolha um resultado da busca ou confirme um ponto no mapa para cadastrar."}</p> : null}
    </div>
  </div>;
}
