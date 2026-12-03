import { MapLoadBoundary } from "./MapLoadBoundary";
import { lazy, Suspense } from "react";
import { hasValidChurchCoordinates, type PublicChurch } from "../../shared/api/churches";
import type { ChurchMapStyle } from "./ChurchMapStylePicker";

const ChurchesMapInner = lazy(() => import("./ChurchesMapInner"));

export function ChurchesMap(props: { churches: PublicChurch[]; mapStyle?: ChurchMapStyle; selectedId?: string; focusSelection?: boolean; carouselHeight?: number; onSelect: (church: PublicChurch) => void; onSelectGroup: (churches: PublicChurch[]) => void; userLocation?: { latitude: number; longitude: number }; panelExpanded?: boolean; overviewKey?: number }) {
  if (import.meta.env.MODE === "test") {
    return <div className="absolute inset-0 z-0 isolate bg-map-background" aria-label="Mapa de igrejas" />;
  }

  if (!props.churches.some(hasValidChurchCoordinates)) {
    return <div className="absolute inset-0 grid place-content-center bg-canvas px-5 text-center text-base leading-6 text-muted">As coordenadas das igrejas ainda não foram informadas.</div>;
  }

  return (
    <MapLoadBoundary><Suspense fallback={<MapFallback />}>
      <ChurchesMapInner {...props} />
    </Suspense></MapLoadBoundary>
  );
}

function MapFallback() {
  return (
    <div role="status" className="pointer-events-none absolute inset-0 z-0 grid place-items-center bg-map-background px-4 pb-24 text-center text-sm text-muted">
      Carregando mapa…
    </div>
  );
}
