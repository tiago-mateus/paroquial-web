import { latLngBounds } from "leaflet";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { CircleMarker, MapContainer, TileLayer, useMap } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import type { PublicChurch } from "../../shared/api/churches";
import { hasValidChurchCoordinates } from "../../shared/api/churches";
import { ChurchMapMarkers } from "./ChurchMapMarkers";
import { ChurchLightMapLayer } from "./ChurchLightMapLayer";
import type { ChurchMapStyle } from "./ChurchMapStylePicker";

const DEFAULT_CENTER: [number, number] = [-23.55052, -46.633308];

export default function ChurchesMapInner({ churches, mapStyle = "light", selectedId, focusSelection = false, carouselHeight = 212, onSelect, onSelectGroup, userLocation, panelExpanded = false, overviewKey = 0 }: { churches: PublicChurch[]; mapStyle?: ChurchMapStyle; selectedId?: string; focusSelection?: boolean; carouselHeight?: number; onSelect: (church: PublicChurch) => void; onSelectGroup: (churches: PublicChurch[]) => void; userLocation?: { latitude: number; longitude: number }; panelExpanded?: boolean; overviewKey?: number }) {
  const validChurches = useMemo(() => churches.filter(hasValidChurchCoordinates), [churches]);
  const initialCenter: [number, number] = validChurches.length
    ? [validChurches[0].latitude, validChurches[0].longitude]
    : DEFAULT_CENTER;

  return (
    <div className="churches-map absolute inset-0 z-0 isolate" aria-label="Mapa de igrejas">
      <MapContainer center={initialCenter} zoom={11} minZoom={2} maxZoom={19} zoomControl={false} scrollWheelZoom={false} zoomAnimation={!window.matchMedia("(prefers-reduced-motion: reduce)").matches} fadeAnimation={!window.matchMedia("(prefers-reduced-motion: reduce)").matches} className="h-full w-full">
        <MapBase key={mapStyle} style={mapStyle} />
        {userLocation ? <CircleMarker center={[userLocation.latitude, userLocation.longitude]} radius={8} pathOptions={{ color: "#ffffff", weight: 3, fillColor: "var(--color-primary)", fillOpacity: 1 }} /> : null}

        <ChurchMapMarkers cluster={false} churches={validChurches} selectedId={selectedId} onSelect={onSelect} onSelectGroup={onSelectGroup} />

        <MapViewport churches={validChurches} selectedId={selectedId} focusSelection={focusSelection} carouselHeight={carouselHeight} userLocation={userLocation} panelExpanded={panelExpanded} overviewKey={overviewKey} />
      </MapContainer>
    </div>
  );
}

function MapBase({ style }: { style: ChurchMapStyle }) {
  const [loading, setLoading] = useState(true);
  const onReady = useCallback(() => setLoading(false), []);
  const eventHandlers = useMemo(() => ({ load: onReady }), [onReady]);
  const streets = style === "streets";
  return <>
    {style === "light" ? <ChurchLightMapLayer onReady={onReady} /> : <TileLayer
      maxZoom={19}
      attribution={streets ? '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' : "Tiles &copy; Esri"}
      url={streets ? "https://tile.openstreetmap.org/{z}/{x}/{y}.png" : "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"}
      eventHandlers={eventHandlers}
    />}
    {loading ? <span role="status" className="pointer-events-none absolute left-1/2 top-1/4 z-[450] -translate-x-1/2 rounded-md bg-surface px-3 py-2 text-center text-sm text-ink">Carregando mapa…</span> : null}
  </>;
}

function MapViewport({ churches, selectedId, focusSelection, carouselHeight, userLocation, panelExpanded, overviewKey }: { churches: PublicChurch[]; selectedId?: string; focusSelection: boolean; carouselHeight: number; userLocation?: { latitude: number; longitude: number }; panelExpanded: boolean; overviewKey?: number }) {
  const map = useMap();
  const previousCamera = useRef<{ selectedId?: string; carouselHeight: number; panelExpanded: boolean } | null>(null);
  const selected = focusSelection ? churches.find(church => church.id === selectedId) : undefined;
  const overview = useCallback(() => {
    if (!churches.length) return;
    map.fitBounds(latLngBounds(churches.map((church) => [church.latitude, church.longitude])), {
      maxZoom: 14,
      paddingTopLeft: [48, 76],
      paddingBottomRight: [76, carouselHeight + 44],
      animate: false,
    });
  }, [churches, map, carouselHeight]);

  useLayoutEffect(() => {
    const previous = previousCamera.current;
    previousCamera.current = { selectedId: selected?.id, carouselHeight, panelExpanded };
    map.invalidateSize({ animate: false, pan: false });
    if (!selected) { overview(); return; }

    const zoom = Math.max(14, map.getZoom());
    const inset = panelExpanded ? map.getSize().y * 0.65 : carouselHeight + 28;
    const point = map.project([selected.latitude, selected.longitude], zoom);
    point.y += Math.max(0, inset / 2 - 30);
    const center = map.unproject(point, zoom);
    const selectionChanged = previous?.selectedId !== selected.id;
    const carouselResized = previous?.carouselHeight !== carouselHeight && previous?.panelExpanded === panelExpanded;
    if (previous && (selectionChanged || carouselResized) && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      // Keep the zoom stable so another selection or carousel measurement can retarget the pan.
      if (map.getZoom() !== zoom) map.setView(map.getCenter(), zoom, { animate: false });
      map.panTo(center, { animate: true, duration: selectionChanged ? 0.5 : 0.25 });
      return;
    }

    map.setView(center, zoom, { animate: false });
  }, [map, overview, overviewKey, selected, panelExpanded, carouselHeight]);

  useEffect(() => {
    if (selected) return;
    map.on("resize", overview);
    return () => { map.off("resize", overview); };
  }, [map, overview, selected]);

  useEffect(() => {
    if (userLocation) { map.stop(); map.flyTo([userLocation.latitude, userLocation.longitude], 13, { duration: 0.85, animate: !window.matchMedia("(prefers-reduced-motion: reduce)").matches }); }
  }, [map, userLocation]);

  return null;
}
