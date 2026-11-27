import matrizIcon from "./igreja-matriz-currentcolor.svg?raw";
import capelaIcon from "./capela-currentcolor.svg?raw";

export const churchPinSize = 44;
export const churchPinHeight = 46;
export const churchPinAnchor: [number, number] = [churchPinSize / 2, churchPinHeight];
export const churchPinPopupAnchor: [number, number] = [0, -churchPinHeight];

const icons = {
  matriz: matrizIcon,
  capela: capelaIcon,
  comunidade: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="8" r="3.5"/><path d="M2 20a7 7 0 0 1 14 0m0-15a3.5 3.5 0 0 1 0 7m3 2a6 6 0 0 1 3 6"/></svg>',
};

export type ChurchPinType = keyof typeof icons;

export function churchPinHtml(type: ChurchPinType, selected = false) {
  return `<span data-marker-type="${type}" class="church-map-pin${selected ? ' church-map-marker--selected' : ''}" aria-hidden="true">
    <span class="church-map-pin-visual">
      ${icons[type].trim().replace("<svg ", '<svg class="church-map-marker" ')}
      <svg class="church-map-pin-shape" viewBox="0 0 34 40"><path d="M17 1C25.8 1 33 8 33 17c0 7.1-4.2 12.1-9 15.4-2 1.4-3.3 3.5-5.3 5.9-.9 1.1-2.5 1.1-3.4 0-2-2.4-3.3-4.5-5.3-5.9C5.2 29.1 1 24.1 1 17 1 8 8.2 1 17 1Z"/></svg>
    </span>
  </span>`;
}
