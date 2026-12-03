import { churchIconSvg } from "./ChurchIcon";

// The box fits the largest pin (matriz, 1.2x of 34x40) plus the selected scale.
export const churchPinSize = 48;
export const churchPinHeight = 52;
export const churchPinAnchor: [number, number] = [churchPinSize / 2, churchPinHeight];
export const churchPinPopupAnchor: [number, number] = [0, -churchPinHeight];
export const churchPinOutline = "M17 1C25.8 1 33 8 33 17c0 7.1-4.2 12.1-9 15.4-2 1.4-3.3 3.5-5.3 5.9-.9 1.1-2.5 1.1-3.4 0-2-2.4-3.3-4.5-5.3-5.9C5.2 29.1 1 24.1 1 17 1 8 8.2 1 17 1Z";

export type ChurchPinType = "matriz" | "capela" | "comunidade";

export function churchPinHtml(type: ChurchPinType, selected = false) {
  return `<span data-marker-type="${type}" class="church-map-pin${selected ? ' church-map-marker--selected' : ''}" aria-hidden="true">
    <span class="church-map-pin-visual">
      ${churchIconSvg}
      <svg class="church-map-pin-shape" viewBox="0 0 34 40"><path d="${churchPinOutline}"/></svg>
    </span>
  </span>`;
}
