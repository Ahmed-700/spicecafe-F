"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { removeImage, uploadImage } from "@/app/admin/actions";
import { Icon } from "@/components/Icon";
import { compressImage, type CompressedImage, formatBytes, ImageReadError } from "@/lib/image-compress";
import { useUi } from "@/store/cart";
import { SaveButton } from "./SaveButton";
import { btnSecondary } from "./ui";

type Target = "item" | "category" | "logo" | "logo_dark" | "hero";
type Phase = "idle" | "preparing" | "preview" | "uploading";

/** True on phones/tablets (touch screens), where a "Take photo" camera button makes sense. */
function useTouchDevice() {
  return useSyncExternalStore(
    (cb) => {
      const mq = window.matchMedia("(pointer: coarse)");
      mq.addEventListener("change", cb);
      return () => mq.removeEventListener("change", cb);
    },
    () => window.matchMedia("(pointer: coarse)").matches,
    () => false,
  );
}

/**
 * Photo upload for items, categories, the logo and the home photo.
 * Upload photo (files) + Take photo (camera, touch devices) → compressed in the browser →
 * preview in the real website frame (✕ to discard) → "Use this photo" uploads it.
 */
export function ImageUploader({
  target,
  id,
  current,
  label = "Photo",
  aspect = "aspect-[4/3]",
  hint = "Any phone photo works: it's made smaller automatically. Landscape (4:3) photos look best.",
}: {
  target: Target;
  id?: string;
  current: string | null;
  label?: string;
  aspect?: string;
  hint?: string;
}) {
  const router = useRouter();
  const touch = useTouchDevice();
  const fileInput = useRef<HTMLInputElement>(null);
  const cameraInput = useRef<HTMLInputElement>(null);

  const [saved, setSaved] = useState<string | null>(current);
  const [draft, setDraft] = useState<CompressedImage | null>(null);
  const [draftSource, setDraftSource] = useState<"file" | "camera">("file");
  const [phase, setPhase] = useState<Phase>("idle");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [justSaved, setJustSaved] = useState(false); // keeps the button for its check mark
  const busy = phase === "preparing" || phase === "uploading";

  // free the preview's memory when it's replaced or the page closes
  useEffect(() => {
    return () => {
      if (draft) URL.revokeObjectURL(draft.previewUrl);
    };
  }, [draft]);

  // warn before leaving with a photo that hasn't been saved yet
  useEffect(() => {
    if (!draft) return;
    const onLeave = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", onLeave);
    return () => window.removeEventListener("beforeunload", onLeave);
  }, [draft]);

  async function onPicked(file: File | undefined, source: "file" | "camera") {
    if (!file) return;
    setError(null);
    setNotice(null);
    setPhase("preparing");
    try {
      const result = await compressImage(file, target);
      setDraft(result);
      setDraftSource(source);
      setPhase("preview");
    } catch (e) {
      setPhase(draft ? "preview" : "idle");
      setError(e instanceof ImageReadError || e instanceof Error ? e.message : "Couldn't read this photo.");
    }
  }

  function discard() {
    setDraft(null);
    setError(null);
    setPhase("idle");
  }

  async function useThisPhoto() {
    if (!draft) return;
    setPhase("uploading");
    setError(null);
    const ext = draft.type === "image/png" ? "png" : draft.type === "image/jpeg" ? "jpg" : "webp";
    const fd = new FormData();
    fd.set("target", target);
    if (id) fd.set("id", id);
    fd.set("file", new File([draft.blob], `photo.${ext}`, { type: draft.type }));
    try {
      const res = await uploadImage(fd);
      if (!res.ok) throw new Error(res.error);
      setSaved(res.data!.url);
      setDraft(null);
      setPhase("idle");
      setJustSaved(true);
      setTimeout(() => setJustSaved(false), 1600);
      setNotice("Saved. The website is updated.");
      router.refresh();
    } catch (e) {
      // keep the preview so the owner can simply try again
      setPhase("preview");
      const reason = (e instanceof Error && e.message ? e.message : "please check the internet connection").replace(/\.+$/, "");
      setError(`Upload failed: ${reason}. Tap "Use this photo" to try again.`);
    }
  }

  function askRemove() {
    useUi.getState().askConfirm({
      title: "Remove this photo?",
      message: "The website will show the placeholder instead.",
      confirmLabel: "Remove",
      cancelLabel: "Keep it",
      onConfirm: async () => {
        setPhase("uploading");
        setError(null);
        const res = await removeImage(target, id);
        setPhase("idle");
        if (!res.ok) return setError(res.error);
        setSaved(null);
        setNotice("Photo removed.");
        router.refresh();
      },
    });
  }

  const shown = draft?.previewUrl ?? saved;

  return (
    <div className="flex flex-col gap-2">
      <span className="font-label text-label-md text-text-secondary">{label}</span>

      {/* the photo, framed exactly like on the website */}
      <div className={`relative w-full max-w-sm overflow-hidden rounded-xl ${target === "logo_dark" ? "bg-[#111317]" : "bg-surface-elevated"} ring-1 ${draft ? "ring-2 ring-primary-container" : "ring-border-subtle"} ${aspect}`}>
        {shown ? (
          <Image
            src={shown}
            alt={draft ? `New ${label.toLowerCase()} preview` : `Current ${label.toLowerCase()}`}
            fill
            sizes="384px"
            className={target === "logo" || target === "logo_dark" ? "object-contain p-2" : "object-cover"}
            unoptimized={shown.startsWith("blob:")}
          />
        ) : (
          <div className="food-placeholder absolute inset-0 flex flex-col items-center justify-center gap-2 text-text-secondary">
            <Icon name="add_photo_alternate" size={40} className="text-placeholder-icon" />
            <span className="font-label text-label-md">Placeholder shown on the website</span>
          </div>
        )}

        {draft && phase !== "uploading" && (
          <>
            <span className="absolute left-2 top-2 rounded-full bg-primary-container px-2.5 py-1 font-label text-label-sm text-on-primary-container">
              Preview · not saved yet
            </span>
            <button
              type="button"
              onClick={discard}
              aria-label="Discard this photo"
              title="Discard this photo"
              className="absolute right-2 top-2 flex h-11 w-11 items-center justify-center rounded-full bg-surface-base/85 text-text-primary shadow-md ring-1 ring-border-subtle backdrop-blur hover:text-chili-neon"
            >
              <Icon name="close" size={22} />
            </button>
          </>
        )}

        {busy && (
          <div role="status" className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-surface-base/75 font-label text-label-lg text-text-primary backdrop-blur-sm">
            <span className="h-7 w-7 animate-spin rounded-full border-[3px] border-border-interactive border-t-primary-container" aria-hidden />
            {phase === "preparing" ? "Preparing photo…" : "Uploading…"}
          </div>
        )}
      </div>

      {draft && (
        <p className="font-body text-body-sm text-text-secondary">
          {draft.width}×{draft.height} · {formatBytes(draft.bytes)}
          {draft.originalBytes > draft.bytes && <> (was {formatBytes(draft.originalBytes)})</>}
        </p>
      )}

      {/* hidden pickers: files, and the camera on phones */}
      <input
        ref={fileInput}
        type="file"
        accept="image/*"
        className="sr-only"
        tabIndex={-1}
        aria-hidden
        onChange={(e) => {
          void onPicked(e.target.files?.[0], "file");
          e.target.value = ""; // allow picking the same file again
        }}
      />
      <input
        ref={cameraInput}
        type="file"
        accept="image/*"
        capture="environment"
        className="sr-only"
        tabIndex={-1}
        aria-hidden
        onChange={(e) => {
          void onPicked(e.target.files?.[0], "camera");
          e.target.value = "";
        }}
      />

      <div className="flex flex-wrap gap-2">
        {draft || justSaved ? (
          <>
            <SaveButton
              pending={phase === "uploading"}
              ok={justSaved}
              disabled={busy || justSaved}
              icon="check"
              label="Use this photo"
              pendingLabel="Uploading…"
              onClick={useThisPhoto}
            />
            {!justSaved && (
              <button
                type="button"
                onClick={() => (draftSource === "camera" ? cameraInput : fileInput).current?.click()}
                disabled={busy}
                className={btnSecondary}
              >
                <Icon name={draftSource === "camera" ? "photo_camera" : "upload"} size={18} />
                {draftSource === "camera" ? "Retake" : "Choose another"}
              </button>
            )}
          </>
        ) : (
          <>
            <button type="button" onClick={() => fileInput.current?.click()} disabled={busy} className={btnSecondary}>
              <Icon name="upload" size={18} /> {saved ? "Change photo" : "Upload photo"}
            </button>
            {touch && (
              <button type="button" onClick={() => cameraInput.current?.click()} disabled={busy} className={btnSecondary}>
                <Icon name="photo_camera" size={18} /> Take photo
              </button>
            )}
            {saved && (
              <button
                type="button"
                onClick={askRemove}
                disabled={busy}
                className="inline-flex min-h-11 items-center gap-2 rounded-lg px-3 font-label text-label-md text-text-secondary hover:text-chili-neon"
              >
                <Icon name="delete" size={18} /> Remove
              </button>
            )}
          </>
        )}
      </div>

      <p className="font-body text-body-sm text-text-secondary">{hint}</p>
      {error && (
        <p role="alert" className="font-body text-body-sm text-chili-neon">
          {error}
        </p>
      )}
      {notice && !error && (
        <p role="status" className="font-body text-body-sm text-mint-glow">
          {notice}
        </p>
      )}
    </div>
  );
}
