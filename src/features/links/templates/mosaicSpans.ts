/**
 * Quais cartões do Mosaico ocupam a largura toda: os destacados e qualquer cartão que ficaria
 * sozinho numa linha, para a grade fechar sem buracos com qualquer quantidade de links.
 */
export function mosaicSpans(links: { featured?: boolean }[]) {
  const wide = links.map((link) => Boolean(link.featured));
  let inRow = 0;
  links.forEach((_, index) => {
    if (wide[index]) {
      if (inRow === 1) wide[index - 1] = true;
      inRow = 0;
    } else inRow = (inRow + 1) % 2;
  });
  if (inRow === 1) wide[links.length - 1] = true;
  return wide;
}
