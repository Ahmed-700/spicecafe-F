import { ImageResponse } from "next/og";
import { BrandMark } from "./brand-image";

export const size = { width: 512, height: 512 };
export const contentType = "image/png";

// Placeholder app icon until the real logo is added (replace with app/icon.png).
export default function Icon() {
  return new ImageResponse(<BrandMark size={512} />, { ...size });
}
