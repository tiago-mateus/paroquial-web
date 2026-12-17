import { TileLayer } from "react-leaflet";
import { ChurchLightMapLayer } from "./ChurchLightMapLayer";
import type { ChurchMapStyle } from "./ChurchMapStylePicker";

const tiles = {
  streets: {
    url: "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
  },
  satellite: {
    url: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
    attribution: "Tiles &copy; Esri",
  },
};

export function ChurchBaseMapLayer({ style }: { style: ChurchMapStyle }) {
  return style === "light"
    ? <ChurchLightMapLayer />
    : <TileLayer key={style} maxZoom={19} {...tiles[style]} />;
}
