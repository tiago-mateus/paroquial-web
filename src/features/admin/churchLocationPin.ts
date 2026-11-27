import { churchPinHeight, churchPinHtml, churchPinSize } from "../churches/churchMarkerIcons";

// Separado do mapa (carregado sob demanda) para o pino fixo do mapa ampliado
// não puxar o Leaflet para o pacote principal.
export const pinSize = churchPinSize;
export const pinHeight = churchPinHeight;

/** Mesmo pino do mapa público, para a secretaria ver como o local vai aparecer. */
export const pinHtml = churchPinHtml("capela", true);
