/* Procedural Swiss-style artboards rendered as SVG data URIs.
   They stand in for client artwork so the image-review canvas works
   offline with zero external assets. */

const svg = (w: number, h: number, body: string) =>
  'data:image/svg+xml;charset=utf-8,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">${body}</svg>`,
  );

const font = `font-family="Inter, Helvetica, Arial, sans-serif"`;

export type ArtVariant = 'poster' | 'social' | 'logo' | 'packaging' | 'storyboard';

export function artwork(variant: ArtVariant, title = 'NORDIC', accent = '#6366f1'): string {
  switch (variant) {
    case 'poster':
      return svg(
        800,
        1100,
        `<rect width="800" height="1100" fill="#f4f4f2"/>
         <g stroke="#e2e2df" stroke-width="1">${Array.from({ length: 11 }, (_, i) => `<line x1="${i * 80}" y1="0" x2="${i * 80}" y2="1100"/>`).join('')}</g>
         <circle cx="520" cy="380" r="250" fill="${accent}"/>
         <rect x="80" y="560" width="400" height="22" fill="#111"/>
         <rect x="80" y="610" width="260" height="22" fill="#111"/>
         <text x="80" y="860" ${font} font-size="150" font-weight="700" letter-spacing="-6" fill="#111">${title}</text>
         <text x="84" y="920" ${font} font-size="26" font-weight="500" fill="#111">Spring / Summer Collection — 2027</text>
         <text x="84" y="1040" ${font} font-size="18" fill="#555">01</text>
         <text x="680" y="1040" ${font} font-size="18" fill="#555">A1 / 594×841</text>`,
      );
    case 'social':
      return svg(
        1080,
        1080,
        `<rect width="1080" height="1080" fill="#0b0b0b"/>
         <rect x="0" y="0" width="540" height="1080" fill="${accent}"/>
         <rect x="540" y="540" width="540" height="540" fill="#f4f4f2"/>
         <text x="80" y="200" ${font} font-size="64" font-weight="700" fill="#fff" letter-spacing="-2">Drop 03</text>
         <text x="600" y="980" ${font} font-size="120" font-weight="700" fill="#0b0b0b" letter-spacing="-5">-30%</text>
         <text x="80" y="980" ${font} font-size="28" font-weight="500" fill="#fff">${title.toLowerCase()}.studio</text>
         <circle cx="810" cy="270" r="140" fill="none" stroke="#fff" stroke-width="16"/>`,
      );
    case 'logo':
      return svg(
        1200,
        800,
        `<rect width="1200" height="800" fill="#fafafa"/>
         <g stroke="#e5e5e5">${Array.from({ length: 13 }, (_, i) => `<line x1="${i * 100}" y1="0" x2="${i * 100}" y2="800"/>`).join('')}${Array.from({ length: 9 }, (_, i) => `<line x1="0" y1="${i * 100}" x2="1200" y2="${i * 100}"/>`).join('')}</g>
         <rect x="300" y="200" width="200" height="400" fill="#111"/>
         <rect x="500" y="200" width="200" height="200" fill="${accent}"/>
         <circle cx="800" cy="500" r="100" fill="#111"/>
         <text x="300" y="700" ${font} font-size="44" font-weight="700" fill="#111" letter-spacing="-1">${title}</text>
         <text x="300" y="740" ${font} font-size="18" fill="#777">Primary mark — construction grid 100u</text>`,
      );
    case 'packaging':
      return svg(
        1200,
        800,
        `<rect width="1200" height="800" fill="#1a1a1a"/>
         <rect x="140" y="140" width="300" height="520" fill="#f4f4f2"/>
         <rect x="450" y="140" width="300" height="520" fill="${accent}"/>
         <rect x="760" y="140" width="300" height="520" fill="#f4f4f2"/>
         <text x="170" y="620" ${font} font-size="54" font-weight="700" fill="#111">${title.slice(0, 4)}</text>
         <text x="480" y="620" ${font} font-size="54" font-weight="700" fill="#fff">No.2</text>
         <text x="790" y="620" ${font} font-size="54" font-weight="700" fill="#111">250g</text>
         <text x="140" y="110" ${font} font-size="18" fill="#888">Dieline v3 — front / side / back</text>`,
      );
    case 'storyboard':
      return svg(
        1200,
        675,
        `<rect width="1200" height="675" fill="#f4f4f2"/>
         ${[0, 1, 2, 3, 4, 5]
           .map((i) => {
             const x = 60 + (i % 3) * 370;
             const y = 60 + Math.floor(i / 3) * 300;
             return `<rect x="${x}" y="${y}" width="340" height="190" fill="#fff" stroke="#111" stroke-width="2"/>
               <circle cx="${x + 100 + i * 25}" cy="${y + 95}" r="${30 + i * 6}" fill="${i === 2 ? accent : '#111'}"/>
               <text x="${x}" y="${y + 225}" ${font} font-size="18" font-weight="600" fill="#111">SH ${String(i + 1).padStart(2, '0')}</text>
               <text x="${x + 70}" y="${y + 225}" ${font} font-size="16" fill="#666">${['Wide establish', 'Push in', 'Logo hit', 'Product macro', 'Hand-off', 'End card'][i]}</text>`;
           })
           .join('')}`,
      );
  }
}

/** Turns stored preview references into something an <img>/<video> can render. */
export function resolvePreview(ref: string): string {
  if (!ref) return '';
  if (ref.startsWith('art://')) {
    const [variant, query = ''] = ref.slice(6).split('?');
    const q = new URLSearchParams(query);
    return artwork(variant as ArtVariant, q.get('title') ?? '', q.get('accent') ?? '#6366f1');
  }
  if (/^(https?:|data:|blob:|\/)/.test(ref)) return ref;
  return import.meta.env.BASE_URL + ref; // bundled file in /public
}
