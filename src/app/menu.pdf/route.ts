import { getMenuPdfBase64 } from "@/lib/menu-pdf/generate";

/**
 * The printable menu: https://www.spices.cafe/menu.pdf (always the current menu).
 * ?design=2 gives Design 2 ("Classic", one styled page per section). ?design=3 is the old
 * address of that same design (it was Design 3 before the old Design 2 was removed), kept so
 * links already shared still work. Anything else gives Design 1.
 * ?download=1 saves it as a file instead of opening it in the browser.
 */
export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const asked = params.get("design");
  const design = asked === "2" || asked === "3" ? 2 : 1;
  const pdf = Buffer.from(await getMenuPdfBase64(design), "base64");
  const download = params.has("download");
  const filename = design === 1 ? "Spices-Cafe-Menu.pdf" : `Spices-Cafe-Menu-Design-${design}.pdf`;
  return new Response(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `${download ? "attachment" : "inline"}; filename="${filename}"`,
      "Content-Length": String(pdf.length),
      // always check for a newer menu; the server keeps a ready-made copy anyway
      "Cache-Control": "public, max-age=0, must-revalidate",
      // a PDF copy of the menu pages: keep it out of Google results
      "X-Robots-Tag": "noindex",
    },
  });
}
