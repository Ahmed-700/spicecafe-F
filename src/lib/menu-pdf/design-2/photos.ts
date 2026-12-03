import "server-only";
import sharp from "sharp";

// Menu photos for the PDF. The site stores photos as WebP, which PDFs can't
// show, so each one is downloaded, cropped to the exact box it is drawn in and
// turned into a small JPEG. A photo that can't be loaded is simply left out
// (the layout works without it), so one broken image never breaks the menu.

export type PhotoBox = { w: number; h: number }; // in PDF points

/** Pixels per PDF point: sharp on phones and fine on paper, without a huge file. */
const SCALE = 2.2;
const TIMEOUT_MS = 10_000;
const PARALLEL = 6;

export type Fetcher = (url: string, init?: RequestInit) => Promise<Response>;

const keyOf = (url: string, box: PhotoBox) => `${url}|${box.w}x${box.h}`;

async function loadOne(url: string, box: PhotoBox, fetcher: Fetcher): Promise<string | null> {
  try {
    const res = await fetcher(url, { signal: AbortSignal.timeout(TIMEOUT_MS) });
    if (!res.ok) return null;
    const input = Buffer.from(await res.arrayBuffer());
    const jpeg = await sharp(input)
      .rotate()
      .resize(Math.round(box.w * SCALE), Math.round(box.h * SCALE), { fit: "cover", position: "centre" })
      .flatten({ background: "#1E1D20" })
      .jpeg({ quality: 70, mozjpeg: true })
      .toBuffer();
    return `data:image/jpeg;base64,${jpeg.toString("base64")}`;
  } catch {
    return null;
  }
}

export class PhotoSet {
  private ready = new Map<string, string | null>();
  private wanted = new Map<string, { url: string; box: PhotoBox }>();

  /** Ask for a photo at a size (call during planning, then load()). */
  want(url: string | null, box: PhotoBox) {
    if (url) this.wanted.set(keyOf(url, box), { url, box });
  }

  async load(fetcher: Fetcher = fetch) {
    const jobs = [...this.wanted.entries()].filter(([k]) => !this.ready.has(k));
    let next = 0;
    const worker = async () => {
      while (next < jobs.length) {
        const [key, { url, box }] = jobs[next++];
        this.ready.set(key, await loadOne(url, box, fetcher));
      }
    };
    await Promise.all(Array.from({ length: Math.min(PARALLEL, jobs.length) }, worker));
  }

  /** The JPEG (as a data URI) for a photo, or null if it isn't there. */
  get(url: string | null, box: PhotoBox): string | null {
    return url ? (this.ready.get(keyOf(url, box)) ?? null) : null;
  }
}
