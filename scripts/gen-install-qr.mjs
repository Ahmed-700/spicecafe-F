// Makes the "scan to install the app" images (public/install) for the admin panel:
// poster.png is the A4 page the owner prints or downloads, qr.png is only the code.
// The code holds nothing but the address below, so it never expires.
// Run: npm run install-qr
import fs from 'node:fs';
import { ImageResponse } from 'next/og.js';
import QRCode from 'qrcode';

const URL = 'https://www.spices.cafe/install';
const OUT = 'public/install';
const A4 = { width: 1654, height: 2339 }; // 200 dots per inch

const font = (weight) => ({
  name: 'Montserrat',
  weight,
  style: 'normal',
  data: fs.readFileSync(`assets/fonts/montserrat-latin-${weight}-normal.woff`),
});
const dataUri = (type, data) => `data:${type};base64,${Buffer.from(data).toString('base64')}`;
const el = (type, style, children, props = {}) => ({ type, props: { ...props, style: { display: 'flex', ...style }, children } });

// plain black on white with a wide white edge, and "Q": still scans with a quarter of it damaged
const code = { errorCorrectionLevel: 'Q', margin: 4, color: { dark: '#000000', light: '#ffffff' } };
const qr = dataUri('image/svg+xml', await QRCode.toString(URL, { ...code, type: 'svg' }));
const logo = dataUri('image/png', fs.readFileSync('public/brand/spices-cafe-logo.png')); // 753 x 386

const poster = el(
  'div',
  { width: '100%', height: '100%', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', background: '#ffffff', color: '#1c1917', fontFamily: 'Montserrat' },
  [
    el('img', { width: 760, height: 390 }, undefined, { src: logo }),
    el('div', { fontSize: 92, fontWeight: 800, marginTop: 70 }, 'Scan to install'),
    el('div', { fontSize: 92, fontWeight: 800 }, 'the Spices Cafe app'),
    el('div', { fontSize: 42, fontWeight: 500, marginTop: 28, color: '#57534e' }, 'Point your phone camera at the code'),
    el('div', { marginTop: 56, padding: 12, border: '8px solid #d62839', borderRadius: 48, background: '#ffffff' }, [
      el('img', { width: 900, height: 900 }, undefined, { src: qr }),
    ]),
    el('div', { fontSize: 50, fontWeight: 700, marginTop: 56 }, URL.replace('https://', '')),
  ],
);

fs.mkdirSync(OUT, { recursive: true });
const image = new ImageResponse(poster, { ...A4, fonts: [font(500), font(700), font(800)] });
fs.writeFileSync(`${OUT}/poster.png`, Buffer.from(await image.arrayBuffer()));
await QRCode.toFile(`${OUT}/qr.png`, URL, { ...code, width: 512 });
console.log(`Wrote ${OUT}/poster.png and ${OUT}/qr.png for ${URL}`);
