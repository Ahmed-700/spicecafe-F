import { ICON_PATHS } from "@/components/icon-paths";

/** Flame mark on the Stitch charcoal background, used for favicons. */
export function BrandMark({ size }: { size: number }) {
  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "radial-gradient(circle at 30% 20%, #3a1414, #111317 70%)",
        borderRadius: size * 0.22,
      }}
    >
      <svg viewBox="0 -960 960 960" width={size * 0.66} height={size * 0.66} fill="#ff544e">
        <path d={ICON_PATHS.local_fire_department.f ?? ICON_PATHS.local_fire_department.o} />
      </svg>
    </div>
  );
}
