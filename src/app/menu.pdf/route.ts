import { getMenuPdfBase64 } from "@/lib/menu-pdf/generate";

/**
 * The printable menu: https://www.spices.cafe/menu.pdf (always the current menu).
 * ?design=2 gives the "Dark & Gold" design, ?design=3 the "Classic 18-page" design
 * (kept side by side until the owner picks one).
 * ?download=1 saves it as a file instead of opening it in the browser.
 */
export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const design = params.get("design") === "2" ? 2 : params.get("design") === "3" ? 3 : 1;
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
