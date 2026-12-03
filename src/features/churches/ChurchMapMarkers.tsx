import { divIcon, latLngBounds, type LatLngTuple } from "leaflet";
import { Church } from "lucide-react";
import { useCallback, useMemo, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { Marker, Tooltip, useMap } from "react-leaflet";
import type { PublicChurch } from "../../shared/api/churches";
import { churchPinAnchor, churchPinHeight, churchPinOutline, churchPinPopupAnchor, churchPinSize } from "./churchMarkerIcons";

function ChurchPin({ church, selected, onSelect }: { church: PublicChurch; selected: boolean; onSelect: (church: PublicChurch) => void }) {
  const { icon, content } = useMemo(() => {
    const content = document.createElement("span");
    const icon = divIcon({ className: "church-map-div-icon", html: content, iconSize: [churchPinSize, churchPinHeight], iconAnchor: churchPinAnchor, popupAnchor: churchPinPopupAnchor });
    return { icon, content };
  }, []);
  const type = church.tipo === "matriz" || church.tipo === "comunidade" ? church.tipo : "capela";
  const label = { matriz: "Matriz", capela: "Capela", comunidade: "Comunidade" }[type];

  return <Marker position={[church.latitude, church.longitude]} title={church.nome} alt={`${church.nome} — ${label}`} zIndexOffset={selected ? 1000 : type === "matriz" ? 500 : 0} icon={icon} eventHandlers={{ click: (event) => { event.target.closeTooltip(); onSelect(church); } }}>
    {createPortal(
      <span data-marker-type={type} className={`church-map-pin${selected ? " church-map-marker--selected" : ""}`} aria-hidden="true">
        <span className="church-map-pin-visual">
          <Church className="church-map-marker" size={selected ? 23 : 16} strokeWidth={selected ? 1.8 : 1.25} />
          <svg className="church-map-pin-shape" viewBox="0 0 34 40"><path d={churchPinOutline} /></svg>
        </span>
      </span>,
      content,
    )}
    <Tooltip direction="top" offset={churchPinPopupAnchor} opacity={1}>{church.nome}</Tooltip>
  </Marker>;
}

type MarkerProps = { cluster?: boolean; churches: PublicChurch[]; selectedId?: string; onSelect: (church: PublicChurch) => void; onSelectGroup: (churches: PublicChurch[]) => void };

export function ChurchMapMarkers({ cluster = true, ...props }: MarkerProps) {
  if (cluster) return <ClusteredChurchMarkers {...props} />;
  return props.churches.map(church => <ChurchPin key={church.id} church={church} selected={church.id === props.selectedId} onSelect={props.onSelect} />);
}

function ClusteredChurchMarkers({ churches, selectedId, onSelect, onSelectGroup }: Omit<MarkerProps, "cluster">) {
  const map = useMap();
  const subscribe = useCallback((update: () => void) => {
    map.on("zoomend", update);
    return () => { map.off("zoomend", update); };
  }, [map]);
  const zoom = useSyncExternalStore(subscribe, () => map.getZoom());
  const groups = useMemo(() => {
    const points = churches.map((church) => map.project([church.latitude, church.longitude], zoom));
    const parents = churches.map((_, index) => index);
    const find = (index: number): number => parents[index] === index ? index : (parents[index] = find(parents[index]));
    // Group overlapping tap areas in screen space, recalculated only after zoom.
    for (let index = 0; index < points.length; index++) {
      for (let other = 0; other < index; other++) {
        if (points[index].distanceTo(points[other]) < 60) parents[find(index)] = find(other);
      }
    }
    const result = new Map<number, PublicChurch[]>();
    churches.forEach((church, index) => {
      const root = find(index);
      const group = result.get(root) ?? [];
      group.push(church);
      result.set(root, group);
    });
    return Array.from(result.values());
  }, [churches, map, zoom]);

  return groups.map((group) => {
    const selected = group.some((church) => church.id === selectedId);
    if (group.length > 1) {
      const position: LatLngTuple = [group.reduce((sum, church) => sum + church.latitude, 0) / group.length, group.reduce((sum, church) => sum + church.longitude, 0) / group.length];
      const sameLocation = group.every((church) => church.latitude === group[0].latitude && church.longitude === group[0].longitude);
      const showList = sameLocation || zoom >= Math.min(18, map.getMaxZoom());
      const label = `${group.length} igrejas próximas — ${showList ? "ver lista" : "ampliar mapa"}`;
      return <Marker key={`group-${group.map((church) => church.id).sort().join("-")}-${showList ? "list" : "zoom"}`} position={position} title={label} alt={label} icon={divIcon({ className: "church-map-div-icon", html: `<span class="church-map-cluster${selected ? " church-map-cluster--selected" : ""}" aria-hidden="true">${group.length}</span>`, iconSize: [48, 48], iconAnchor: [24, 24] })} eventHandlers={{ click: () => {
        if (showList) { onSelectGroup(group); return; }
        map.fitBounds(latLngBounds(group.map((church) => [church.latitude, church.longitude])), { paddingTopLeft: [64, 64], paddingBottomRight: [76, 160], maxZoom: Math.min(map.getZoom() + 3, 18), animate: !window.matchMedia("(prefers-reduced-motion: reduce)").matches });
      } }}><Tooltip direction="top" offset={[0, -24]} opacity={1}>{label}</Tooltip></Marker>;
    }
    const church = group[0];
    return <ChurchPin key={church.id} church={church} selected={selected} onSelect={onSelect} />;
  });
}
