"use client";

import Image, { type ImageProps } from "next/image";

// Kept outside the component so they run once per photo, not on every render.
const onMount = (img: HTMLImageElement | null) => {
  if (!img || img.complete) return;
  img.dataset.photo = "waiting";
  // Not next/image's onError: with it, Next restarts the download when the page starts,
  // which would hide photos that are already on screen.
  img.addEventListener("error", () => delete img.dataset.photo, { once: true });
};
const onLoad = (e: React.SyntheticEvent<HTMLImageElement>) => {
  const img = e.currentTarget;
  if (img.dataset.photo === "waiting") img.dataset.photo = "wipe";
};

/**
 * A photo that shows a soft shine while it loads, then wipes in.
 * Photos that are already there when the page starts are never hidden, and without
 * JavaScript this is a plain image (styles: "photo loading" in globals.css).
 */
export function Photo({ alt, ...props }: ImageProps) {
  return (
    <>
      <Image {...props} alt={alt} ref={onMount} onLoad={onLoad} />
      <span aria-hidden className="photo-shine shine" />
    </>
  );
}
