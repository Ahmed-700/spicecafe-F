import type { Metadata } from "next";
import { PrintPoster } from "@/components/admin/PrintPoster";

// Opened by "Print QR" in the admin panel. The title is also the file name for "Save as PDF".
export const metadata: Metadata = {
  title: { absolute: "Spices Cafe - Install QR" },
  robots: { index: false, follow: false },
};

export default function PrintPage() {
  return <PrintPoster />;
}
