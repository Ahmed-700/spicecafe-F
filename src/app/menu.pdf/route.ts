import { getMenuPdfBase64 } from "@/lib/menu-pdf/generate";

/**
 * The printable menu: https://www.spices.cafe/menu.pdf (always the current menu).
 * ?download=1 saves it as a file instead of opening it in the browser.
 */
export async function GET(request: Request) {
  const pdf = Buffer.from(await getMenuPdfBase64(), "base64");
  const download = new URL(request.url).searchParams.has("download");
  return new Response(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `${download ? "attachment" : "inline"}; filename="Spices-Cafe-Menu.pdf"`,
      "Content-Length": String(pdf.length),
      // always check for a newer menu; the server keeps a ready-made copy anyway
      "Cache-Control": "public, max-age=0, must-revalidate",
      // a PDF copy of the menu pages: keep it out of Google results
      "X-Robots-Tag": "noindex",
    },
  });
}
