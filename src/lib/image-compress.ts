// Client-side photo compression (runs in the browser before uploading).
//
// The photo is redrawn on a <canvas> at a sensible size and saved as WebP:
// small enough for fast uploads, fast pages and little storage, but sharp
// enough for food photos (quality never goes below 0.72).
// Redrawing also drops hidden data such as the phone's GPS location.

export type ImagePreset = "item" | "category" | "hero" | "logo" | "logo_dark";

const PRESETS: Record<ImagePreset, { maxSide: number; keepAlpha: boolean }> = {
  item: { maxSide: 1600, keepAlpha: false },
  category: { maxSide: 1600, keepAlpha: false },
  hero: { maxSide: 1920, keepAlpha: false },
  logo: { maxSide: 1200, keepAlpha: true }, // keep transparent backgrounds
  logo_dark: { maxSide: 1200, keepAlpha: true },
};

/** Quality steps: start high, step down only if the file is still big. Never below 0.72 (blurry). */
const QUALITY_STEPS = [0.82, 0.76, 0.72];
const TARGET_BYTES = 500 * 1024;
/** Very large photos are shrunk while reading, so phones don't run out of memory. */
const HUGE_FILE_BYTES = 15 * 1024 * 1024;

export type CompressedImage = {
  blob: Blob;
  /** object URL for the preview; call URL.revokeObjectURL when done */
  previewUrl: string;
  width: number;
  height: number;
  bytes: number;
  originalBytes: number;
  type: string;
};

export class ImageReadError extends Error {
  constructor() {
    super(
      "This photo format isn't supported on this device. Please use a JPG or PNG photo, or take one with the camera button.",
    );
  }
}

type Source = { image: CanvasImageSource; width: number; height: number; close: () => void };

async function decode(file: File): Promise<Source> {
  if (typeof createImageBitmap === "function") {
    try {
      const options: ImageBitmapOptions = { imageOrientation: "from-image" }; // phones: never sideways
      if (file.size > HUGE_FILE_BYTES) {
        options.resizeWidth = 3200;
        options.resizeQuality = "high";
      }
      const bmp = await createImageBitmap(file, options);
      return { image: bmp, width: bmp.width, height: bmp.height, close: () => bmp.close() };
    } catch {
      // fall through to <img> decoding (older Safari, unsupported options)
    }
  }
  const url = URL.createObjectURL(file);
  const img = new Image();
  img.decoding = "async";
  img.src = url;
  try {
    await img.decode();
  } catch {
    URL.revokeObjectURL(url);
    throw new ImageReadError();
  }
  // <img> applies EXIF orientation automatically in modern browsers
  return { image: img, width: img.naturalWidth, height: img.naturalHeight, close: () => URL.revokeObjectURL(url) };
}

function makeCanvas(width: number, height: number) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Your browser can't prepare photos. Please try another browser.");
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  return { canvas, ctx };
}

function toBlob(canvas: HTMLCanvasElement, type: string, quality?: number) {
  return new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, quality));
}

export async function compressImage(file: File, preset: ImagePreset): Promise<CompressedImage> {
  if (file.type && !file.type.startsWith("image/")) throw new ImageReadError();
  const { maxSide, keepAlpha } = PRESETS[preset];
  const src = await decode(file);

  try {
    if (!src.width || !src.height) throw new ImageReadError();
    // never enlarge small photos
    const scale = Math.min(1, maxSide / Math.max(src.width, src.height));
    const targetW = Math.max(1, Math.round(src.width * scale));
    const targetH = Math.max(1, Math.round(src.height * scale));

    // Shrink in halving steps for big reductions (one big jump looks jagged/soft).
    let current: CanvasImageSource = src.image;
    let w = src.width;
    let h = src.height;
    while (w / 2 >= targetW && h / 2 >= targetH) {
      w = Math.round(w / 2);
      h = Math.round(h / 2);
      const step = makeCanvas(w, h);
      step.ctx.drawImage(current, 0, 0, w, h);
      current = step.canvas;
    }

    const { canvas, ctx } = makeCanvas(targetW, targetH);
    ctx.drawImage(current, 0, 0, targetW, targetH);

    // WebP first; if this browser can't make WebP, fall back to JPEG (or PNG for transparent logos).
    let type = "image/webp";
    let blob: Blob | null = null;
    for (const q of QUALITY_STEPS) {
      blob = await toBlob(canvas, type, q);
      if (!blob || blob.type !== "image/webp") break;
      if (blob.size <= TARGET_BYTES) break;
    }
    if (!blob || blob.type !== "image/webp") {
      if (keepAlpha) {
        type = "image/png";
        blob = await toBlob(canvas, type);
      } else {
        // JPEG has no transparency: paint white behind the photo
        const flat = makeCanvas(targetW, targetH);
        flat.ctx.fillStyle = "#ffffff";
        flat.ctx.fillRect(0, 0, targetW, targetH);
        flat.ctx.drawImage(canvas, 0, 0);
        type = "image/jpeg";
        for (const q of [0.85, 0.8, 0.75]) {
          blob = await toBlob(flat.canvas, type, q);
          if (blob && blob.size <= TARGET_BYTES) break;
        }
      }
    }
    if (!blob) throw new Error("Couldn't prepare this photo. Please try another one.");

    return {
      blob,
      previewUrl: URL.createObjectURL(blob),
      width: targetW,
      height: targetH,
      bytes: blob.size,
      originalBytes: file.size,
      type: blob.type || type,
    };
  } finally {
    src.close();
  }
}

/** 312 KB / 4.8 MB */
export function formatBytes(bytes: number) {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}
