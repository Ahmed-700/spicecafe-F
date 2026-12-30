import { APP_VERSION, serviceWorkerSource } from "@/lib/service-worker";

/** The service worker file. Its headers (always check for a new one) are in next.config.ts. */
export function GET() {
  return new Response(serviceWorkerSource(APP_VERSION), {
    headers: {
      "Content-Type": "application/javascript; charset=utf-8",
      "Cache-Control": "public, max-age=0, must-revalidate",
    },
  });
}
