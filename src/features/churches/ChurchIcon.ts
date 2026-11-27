import { createLucideIcon } from "lucide-react";

// Lucide Church geometry shared by the React navigation and Leaflet's SVG markup.
const paths = [
  "M10 9h4",
  "M12 7v5",
  "M14 22v-4a2 2 0 0 0-4 0v4",
  "M18 22V5.618a1 1 0 0 0-.553-.894l-4.553-2.277a2 2 0 0 0-1.788 0L6.553 4.724A1 1 0 0 0 6 5.618V22",
  "m18 7 3.447 1.724a1 1 0 0 1 .553.894V20a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9.618a1 1 0 0 1 .553-.894L6 7",
];

export const ChurchIcon = createLucideIcon("Church", paths.map((d) => ["path", { d, key: d }]));
export const churchIconSvg = `<svg class="church-map-marker" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths.map((d) => `<path d="${d}"/>`).join("")}</svg>`;
