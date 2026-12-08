// The cafe's logo ("SPICES Cafe" with the smiling chili) for the PDF menus.
// tone "dark": black lettering, for light paper; "light": cream lettering, for dark pages.
// Files: assets/brand/7-spices-cafe-final-logo (bundled for /menu.pdf in next.config.ts).
import fs from "node:fs";
import path from "node:path";
import { Image } from "@react-pdf/renderer";

const FILES = {
  dark: "spices-cafe-final-logo.png",
  light: "spices-cafe-final-logo-dark-mode.png",
};
/** width / height of the logo files */
export const LOGO_RATIO = 753 / 386;

const cache = new Map<keyof typeof FILES, Buffer>();
function logoData(tone: keyof typeof FILES) {
  let data = cache.get(tone);
  if (!data) {
    data = fs.readFileSync(path.join(process.cwd(), "assets", "brand", "7-spices-cafe-final-logo", FILES[tone]));
    cache.set(tone, data);
  }
  return { data, format: "png" as const };
}

export function Wordmark({ height, tone }: { height: number; tone: keyof typeof FILES }) {
  // eslint-disable-next-line jsx-a11y/alt-text -- a PDF image, not an HTML <img>
  return <Image src={logoData(tone)} style={{ width: height * LOGO_RATIO, height }} />;
}
