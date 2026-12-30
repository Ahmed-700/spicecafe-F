// Makes the installed-app icons (public/icons) from the cafe's final logo.
// Solid cream background: the logo's black letters stay readable on any home screen.
// (The iPhone icon is src/app/apple-icon.png, already 180x180 on the same cream.)
// Run: npm run app-icons
import fs from 'node:fs';
import sharp from 'sharp';

const LOGO = 'assets/brand/7-spices-cafe-final-logo/spices-cafe-final-logo.png';
const OUT = 'public/icons';
const CREAM = '#faf7f2';

// logo width as a share of the icon. Maskable: Android may crop to a circle 80% wide,
// so the whole logo (about 2:1) has to fit inside that circle.
const ICONS = [
  { file: 'icon-192.png', size: 192, logo: 0.88 },
  { file: 'icon-512.png', size: 512, logo: 0.88 },
  { file: 'icon-maskable-512.png', size: 512, logo: 0.7 },
];

fs.mkdirSync(OUT, { recursive: true });
for (const { file, size, logo } of ICONS) {
  const art = await sharp(LOGO).resize({ width: Math.round(size * logo) }).toBuffer();
  await sharp({ create: { width: size, height: size, channels: 3, background: CREAM } })
    .composite([{ input: art, gravity: 'centre' }])
    .png({ compressionLevel: 9 })
    .toFile(`${OUT}/${file}`);
  console.log(`Wrote ${OUT}/${file}`);
}
