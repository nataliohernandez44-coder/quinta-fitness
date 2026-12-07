const CODE39_MAP: Record<string, string> = {
  '0': 'nnnwwnwnn',
  '1': 'wnnwnnnnw',
  '2': 'nnwwnnnnw',
  '3': 'wnwwnnnnn',
  '4': 'nnnwwnnnw',
  '5': 'wnnwwnnnn',
  '6': 'nnwwwnnnn',
  '7': 'nnnwnnwnw',
  '8': 'wnnwnnwnn',
  '9': 'nnwwnnwnn',
  A: 'wnnnnwnnw',
  B: 'nnwnnwnnw',
  C: 'wnwnnwnnn',
  D: 'nnnnwwnnw',
  E: 'wnnnwwnnn',
  F: 'nnwnwwnnn',
  G: 'nnnnnwwnw',
  H: 'wnnnnwwnn',
  I: 'nnwnnwwnn',
  J: 'nnnnwwwnn',
  K: 'wnnnnnnww',
  L: 'nnwnnnnww',
  M: 'wnwnnnnwn',
  N: 'nnnnwnnww',
  O: 'wnnnwnnwn',
  P: 'nnwnwnnwn',
  Q: 'nnnnnnwww',
  R: 'wnnnnnwwn',
  S: 'nnwnnnwwn',
  T: 'nnnnwnwwn',
  U: 'wwnnnnnnw',
  V: 'nwwnnnnnw',
  W: 'wwwnnnnnn',
  X: 'nwnnwnnnw',
  Y: 'wwnnwnnnn',
  Z: 'nwwnwnnnn',
  '-': 'nwnnnnwnw',
  '.': 'wwnnnnwnn',
  ' ': 'nwwnnnwnn',
  '$': 'nwnwnwnnn',
  '/': 'nwnwnnnwn',
  '+': 'nwnnnwnwn',
  '%': 'nnnwnwnwn',
  '*': 'nwnnwnwnn',
};

export interface BarcodeBar {
  x: number;
  width: number;
}

export function formatearCodigoSocio(idCliente: number): string {
  return `QF-${String(idCliente).padStart(6, '0')}`;
}

export function generarBarrasCode39(texto: string): { bars: BarcodeBar[]; width: number } {
  const normalizado = `*${texto.trim().toUpperCase()}*`;
  const narrow = 2;
  const wide = 5;
  const gap = 2;

  const bars: BarcodeBar[] = [];
  let x = 10;

  for (const ch of normalizado) {
    const pattern = CODE39_MAP[ch] ?? CODE39_MAP['-'];
    for (let i = 0; i < pattern.length; i++) {
      const w = pattern[i] === 'w' ? wide : narrow;
      if (i % 2 === 0) {
        bars.push({ x, width: w });
      }
      x += w;
    }
    x += gap;
  }

  return { bars, width: x + 10 };
}

export function construirSvgCodigoBarras(texto: string, height = 64): string {
  const { bars, width } = generarBarrasCode39(texto);
  const rects = bars
    .map((b) => `<rect x="${b.x}" y="6" width="${b.width}" height="${height}" fill="#0f172a" />`)
    .join('');

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height + 28}" width="100%" height="${height + 28}" style="background:#ffffff;border-radius:8px;padding:4px;">${rects}<text x="${width / 2}" y="${height + 22}" text-anchor="middle" font-family="monospace" font-size="13" font-weight="bold" fill="#0f172a">${texto.toUpperCase()}</text></svg>`;
}
