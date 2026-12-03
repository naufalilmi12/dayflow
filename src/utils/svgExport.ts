import { BrandPolarity } from '../components/brand/DayflowLogos';

const UPPER_ARCH =
  'M 11 39.5 V 13 A 3 3 0 0 1 14 10 H 31 A 22 22 0 0 1 50.425 21.672 A 4.5 4.5 0 0 1 42.478 25.897 A 13 13 0 0 0 31 19 H 20 V 33.8 C 17.4 35.8 14.2 37.8 11 39.5 Z';

const LOWER_FLOW =
  'M 11 45.2 C 14.2 43.5 17.4 41.5 20 39.5 V 45 H 31 A 13 13 0 0 0 43.496 35.583 A 4.5 4.5 0 0 1 52.148 38.064 A 22 22 0 0 1 31 54 H 14 A 3 3 0 0 1 11 51 V 45.2 Z';

const INNER_WAVE = 'M 25.5 36.2 C 30.2 36.2 32.8 29.2 38.2 29.2';

const WORDMARK_PATHS = (fill: string) => `
  <path fill-rule="evenodd" clip-rule="evenodd" d="M 2 3 H 11 A 11 11 0 0 1 11 25 H 2 V 3 Z M 5.5 6.5 V 21.5 H 11 A 7.5 7.5 0 0 0 11 6.5 H 5.5 Z" fill="${fill}"/>
  <path fill-rule="evenodd" clip-rule="evenodd" d="M 37.2 3 H 40.8 L 50 25 H 46.1 L 43.8 19.5 H 34.2 L 31.9 25 H 28 L 37.2 3 Z M 39 7.8 L 35.5 16.2 H 42.5 L 39 7.8 Z" fill="${fill}"/>
  <path d="M 53 3 H 57.1 L 63.5 13.6 L 69.9 3 H 74 L 65.3 16.8 V 25 H 61.7 V 16.8 L 53 3 Z" fill="${fill}"/>
  <path d="M 81 3 H 98 V 6.5 H 84.6 V 12.6 H 95.5 V 16 H 84.6 V 25 H 81 V 3 Z" fill="${fill}"/>
  <path d="M 105 3 H 108.6 V 21.5 H 121 V 25 H 105 V 3 Z" fill="${fill}"/>
  <path fill-rule="evenodd" clip-rule="evenodd" d="M 138.5 2.8 A 11.5 11.2 0 1 0 138.5 25.2 A 11.5 11.2 0 1 0 138.5 2.8 Z M 138.5 6.3 A 7.9 7.7 0 1 1 138.5 21.7 A 7.9 7.7 0 1 1 138.5 6.3 Z" fill="${fill}"/>
  <path d="M 158 3 H 161.8 L 166.3 19.6 L 171.6 3 H 175.4 L 180.7 19.6 L 185.2 3 H 189 L 182.7 25 H 178.7 L 173.5 9.2 L 168.3 25 H 164.3 L 158 3 Z" fill="${fill}"/>
`;

function getPalette(polarity: BrandPolarity) {
  const primary =
    polarity === 'dark' || polarity === 'mono-white'
      ? '#F8FAFC'
      : polarity === 'mono-black'
        ? '#000000'
        : '#071426';
  const isMono = polarity === 'mono-white' || polarity === 'mono-black';
  return {
    primary,
    isMono,
    wave: polarity === 'mono-white' ? '#FFFFFF' : polarity === 'mono-black' ? '#000000' : '#38BDF8',
  };
}

export function buildSymbolSvg(polarity: BrandPolarity = 'dark'): string {
  const { primary, isMono, wave } = getPalette(polarity);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" fill="none">
  ${
    !isMono
      ? `<defs><linearGradient id="df-flow" x1="11" y1="54" x2="52" y2="35" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#2563EB"/><stop offset="100%" stop-color="#38BDF8"/></linearGradient></defs>`
      : ''
  }
  <path d="${UPPER_ARCH}" fill="${primary}"/>
  <path d="${LOWER_FLOW}" fill="${isMono ? primary : 'url(#df-flow)'}"/>
  <path d="${INNER_WAVE}" stroke="${wave}" stroke-width="5.6" stroke-linecap="round"/>
</svg>`;
}

export function buildWordmarkSvg(polarity: BrandPolarity = 'dark'): string {
  const { primary } = getPalette(polarity);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 191 28" fill="none">${WORDMARK_PATHS(primary)}</svg>`;
}

export function buildPrimarySvg(polarity: BrandPolarity = 'dark'): string {
  const { primary, isMono, wave } = getPalette(polarity);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 120" fill="none">
  ${
    !isMono
      ? `<defs><linearGradient id="df-flow" x1="11" y1="54" x2="52" y2="35" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#2563EB"/><stop offset="100%" stop-color="#38BDF8"/></linearGradient></defs>`
      : ''
  }
  <g transform="translate(78, 8)">
    <path d="${UPPER_ARCH}" fill="${primary}"/>
    <path d="${LOWER_FLOW}" fill="${isMono ? primary : 'url(#df-flow)'}"/>
    <path d="${INNER_WAVE}" stroke="${wave}" stroke-width="5.6" stroke-linecap="round"/>
  </g>
  <g transform="translate(14.5, 84)">
    ${WORDMARK_PATHS(primary)}
  </g>
</svg>`;
}

export function buildHorizontalSvg(polarity: BrandPolarity = 'dark'): string {
  const { primary, isMono, wave } = getPalette(polarity);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 280 64" fill="none">
  ${
    !isMono
      ? `<defs><linearGradient id="df-flow" x1="11" y1="54" x2="52" y2="35" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#2563EB"/><stop offset="100%" stop-color="#38BDF8"/></linearGradient></defs>`
      : ''
  }
  <g transform="translate(8, 8) scale(0.75)">
    <path d="${UPPER_ARCH}" fill="${primary}"/>
    <path d="${LOWER_FLOW}" fill="${isMono ? primary : 'url(#df-flow)'}"/>
    <path d="${INNER_WAVE}" stroke="${wave}" stroke-width="5.6" stroke-linecap="round"/>
  </g>
  <g transform="translate(72, 18)">
    ${WORDMARK_PATHS(primary)}
  </g>
</svg>`;
}

export function buildAppIconSvg(): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128" fill="none">
  <defs>
    <linearGradient id="df-bg" x1="16" y1="8" x2="112" y2="120" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#0D1B30"/>
      <stop offset="100%" stop-color="#071426"/>
    </linearGradient>
    <linearGradient id="df-flow" x1="22" y1="108" x2="104" y2="70" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#2563EB"/>
      <stop offset="100%" stop-color="#38BDF8"/>
    </linearGradient>
  </defs>
  <rect x="2" y="2" width="124" height="124" rx="28" fill="url(#df-bg)"/>
  <rect x="2.75" y="2.75" width="122.5" height="122.5" rx="27.25" stroke="#38BDF8" stroke-opacity="0.16" stroke-width="1.5"/>
  <g transform="translate(24, 24) scale(1.25)">
    <path d="${UPPER_ARCH}" fill="#F8FAFC"/>
    <path d="${LOWER_FLOW}" fill="url(#df-flow)"/>
    <path d="${INNER_WAVE}" stroke="#38BDF8" stroke-width="5.6" stroke-linecap="round"/>
  </g>
</svg>`;
}

export function buildFaviconSvg(): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" fill="none">
  <defs>
    <linearGradient id="df-fav-flow" x1="6" y1="27" x2="27" y2="17" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#2563EB"/>
      <stop offset="100%" stop-color="#38BDF8"/>
    </linearGradient>
  </defs>
  <rect width="32" height="32" rx="7.5" fill="#071426"/>
  <path d="M7 19.6V7.5A1.5 1.5 0 0 1 8.5 6H15.5A10 10 0 0 1 25.25 13.65A2.25 2.25 0 0 1 20.9 14.8A5.5 5.5 0 0 0 15.5 10.5H11.5V17.4C10 18.2 8.5 18.9 7 19.6Z" fill="#F8FAFC"/>
  <path d="M7 22.8C8.6 22.1 10.1 21.3 11.5 20.5V21.5H15.5A5.5 5.5 0 0 0 20.68 18.02A2.25 2.25 0 0 1 24.92 19.55A10 10 0 0 1 15.5 26H8.5A1.5 1.5 0 0 1 7 24.5V22.8Z" fill="url(#df-fav-flow)"/>
</svg>`;
}

export function downloadSvgFile(filename: string, svgContent: string): void {
  const blob = new Blob([svgContent], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
