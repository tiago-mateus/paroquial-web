import { CalendarDays, Heart, Home } from "lucide-react";
import type { PublicChurch } from "../../shared/api/churches";
import { publicParishPath } from "../../shared/lib/publicParishRoutes";
import { ChurchIcon } from "../churches/ChurchIcon";
import type { ResolvedLinksPage, ShortcutItem } from "./templates/types";

/**
 * Atalhos para as áreas do Paroquial. `churches` segue o estado do mapa:
 * `undefined` enquanto carrega (mostra), `null` quando indisponível ou com erro, lista vazia sem igrejas.
 * O atalho some nesses dois últimos casos para não levar a uma tela sem conteúdo.
 */
export function buildShortcuts(tenantSlug: string, config: ResolvedLinksPage["shortcuts"], churches?: PublicChurch[] | null): ShortcutItem[] {
  if (!config.enabled) return [];
  const churchesAvailable = churches === undefined || (churches !== null && churches.length > 0);
  const items: ShortcutItem[] = [];
  if (config.agenda) items.push({ id: "agenda", label: "Agenda", hint: "Horários de missas e eventos", href: publicParishPath("calendar", tenantSlug), icon: CalendarDays });
  if (config.churches && churchesAvailable) {
    const count = churches?.length;
    const hint = count === 1 ? "1 local no mapa" : count ? `${count} locais no mapa` : "Capelas e como chegar";
    items.push({ id: "churches", label: "Igrejas", hint, href: publicParishPath("churches", tenantSlug), icon: ChurchIcon });
  }
  if (config.portal) items.push({ id: "portal", label: "Início", hint: "Avisos e liturgia do dia", href: publicParishPath("home", tenantSlug), icon: Home });
  if (config.community) items.push({ id: "community", label: "Comunidade", hint: "Intenções e orações", href: publicParishPath("community", tenantSlug), icon: Heart });
  return items;
}
