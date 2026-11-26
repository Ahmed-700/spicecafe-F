"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { removeImage, uploadImage } from "@/app/admin/actions";
import { Icon } from "@/components/Icon";
import { btnSecondary } from "./ui";

/** Photo upload with preview. Re-encoded to WebP on the server. */
export function ImageUploader({
  target,
  id,
  current,
  label = "Photo",
  aspect = "aspect-[4/3]",
  hint = "JPG, PNG or WebP, up to 5 MB. Square or 4:3 photos look best.",
}: {
  target: "item" | "category" | "logo" | "hero";
  id?: string;
  current: string | null;
  label?: string;
  aspect?: string;
  hint?: string;
}) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(current);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  function onFile(file: File | undefined) {
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) return setError("Photo is too big (max 5 MB).");
    setError(null);
    const local = URL.createObjectURL(file);
    setPreview(local);
    const fd = new FormData();
    fd.set("target", target);
    if (id) fd.set("id", id);
    fd.set("file", file);
    start(async () => {
      const res = await uploadImage(fd);
      if (!res.ok) {
        setError(res.error);
        setPreview(current);
      } else {
        setPreview(res.data!.url);
        router.refresh();
      }
      URL.revokeObjectURL(local);
    });
  }

  return (
    <div className="flex flex-col gap-2">
      <span className="font-label text-label-md text-text-secondary">{label}</span>
      <div className={`relative w-full max-w-sm overflow-hidden rounded-xl bg-surface-elevated ring-1 ring-border-subtle ${aspect}`}>
        {preview ? (
          <Image src={preview} alt={`${label} preview`} fill sizes="384px" className="object-cover" unoptimized={preview.startsWith("blob:")} />
        ) : (
          <div className="food-placeholder absolute inset-0 flex flex-col items-center justify-center gap-2 text-text-secondary">
            <Icon name="add_photo_alternate" size={40} className="text-primary-container/70" />
            <span className="font-label text-label-md">Placeholder shown on the website</span>
          </div>
        )}
        {pending && <div className="absolute inset-0 flex items-center justify-center bg-surface-base/70 font-label text-label-lg text-text-primary">Uploading…</div>}
      </div>
      <div className="flex flex-wrap gap-2">
        <input
          ref={input}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/avif"
          className="sr-only"
          onChange={(e) => onFile(e.target.files?.[0])}
          aria-label={`Upload ${label}`}
        />
        <button type="button" onClick={() => input.current?.click()} disabled={pending} className={btnSecondary}>
          <Icon name="upload" size={18} /> {preview ? "Change photo" : "Upload photo"}
        </button>
        {preview && !pending && (
          <button
            type="button"
            onClick={() =>
              start(async () => {
                const res = await removeImage(target, id);
                if (res.ok) {
                  setPreview(null);
                  router.refresh();
                } else setError(res.error);
              })
            }
            className="inline-flex min-h-11 items-center gap-2 rounded-lg px-3 font-label text-label-md text-text-secondary hover:text-chili-neon"
          >
            <Icon name="delete" size={18} /> Remove
          </button>
        )}
      </div>
      <p className="font-body text-body-sm text-text-secondary">{hint}</p>
      {error && <p className="font-body text-body-sm text-chili-neon">{error}</p>}
    </div>
  );
}
