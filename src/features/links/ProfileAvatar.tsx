import { MapPin } from "lucide-react";
import { useState } from "react";
import { ChurchIcon } from "../churches/ChurchIcon";

/** Foto de perfil da paróquia. Sem foto, ou se ela falhar, mostra o ícone de igreja. */
export function ProfileAvatar({ url, size, rounded = "rounded-full", className = "" }: { url: string | null; size: number; rounded?: string; className?: string }) {
  const [failed, setFailed] = useState<string | null>(null);
  const box = { width: size, height: size };
  const shape = `shrink-0 overflow-hidden ${rounded} ${className}`;
  if (url && failed !== url) return <img src={url} alt="" width={size} height={size} style={box} onError={() => setFailed(url)} className={`${shape} block border border-line object-cover`} />;
  return <span aria-hidden="true" style={box} className={`${shape} grid place-items-center border border-line bg-selection text-primary`}><ChurchIcon size={Math.round(size * 0.5)} /></span>;
}

export function LocationLine({ location, className = "" }: { location: string; className?: string }) {
  if (!location) return null;
  return <p className={`m-0 flex min-w-0 items-center gap-1.5 text-sm font-medium leading-5 ${className}`}><MapPin aria-hidden="true" size={14} className="shrink-0" /><span className="min-w-0 [overflow-wrap:anywhere]">{location}</span></p>;
}
