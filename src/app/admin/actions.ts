"use server";

import { updateTag } from "next/cache";
import sharp, { type Metadata as SharpMetadata } from "sharp";
import { z } from "zod";
import { assertOwner, assertStaff } from "@/lib/auth";
import { MENU_TAG, SETTINGS_TAG } from "@/lib/menu";
import { cleanMapEmbedUrl } from "@/lib/structured-data";
import { createSessionClient } from "@/lib/supabase/server";

export type ActionResult<T = undefined> = { ok: true; data?: T } | { ok: false; error: string };

async function run<T>(fn: () => Promise<T>): Promise<ActionResult<T>> {
  try {
    return { ok: true, data: await fn() };
  } catch (e) {
    const message = e instanceof z.ZodError ? e.issues[0]?.message : e instanceof Error ? e.message : "Something went wrong";
    return { ok: false, error: message ?? "Something went wrong" };
  }
}

function check<T extends { error: { message: string } | null }>(res: T): T {
  if (res.error) throw new Error(res.error.message);
  return res;
}

const slugify = (s: string) =>
  s
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60) || "item";

const money = z.coerce.number().int("Prices must be whole rupees").min(0).max(1_000_000);

/* ---------------------------------- store ---------------------------------- */

export async function setAcceptingOrders(accepting: boolean) {
  return run(async () => {
    const staff = await assertOwner();
    const supabase = await createSessionClient();
    check(await supabase.from("settings").update({ is_accepting_orders: accepting, updated_by: staff.userId }).eq("id", true));
    updateTag(SETTINGS_TAG);
  });
}

/* ------------------------------ availability ------------------------------ */

export async function setItemAvailable(itemId: string, available: boolean) {
  return run(async () => {
    await assertStaff();
    const supabase = await createSessionClient();
    check(await supabase.rpc("set_item_availability", { p_item_id: itemId, p_available: available }));
    updateTag(MENU_TAG);
  });
}

export async function setVariantAvailable(variantId: string, available: boolean) {
  return run(async () => {
    await assertStaff();
    const supabase = await createSessionClient();
    check(await supabase.rpc("set_variant_availability", { p_variant_id: variantId, p_available: available }));
    updateTag(MENU_TAG);
  });
}

/* ---------------------------------- items ---------------------------------- */

const variantSchema = z.object({
  id: z.string().uuid().optional(),
  label: z.string().trim().min(1, "Every size needs a label").max(40),
  price: money,
  price_dine_in: money.nullable(),
  is_available: z.boolean(),
});

const clock = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d(:00)?$/, "Use a time like 12:00").transform((t) => t.slice(0, 5));
const DAY_KEYS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"] as const;

const itemSchema = z.object({
  id: z.string().uuid().optional(),
  category_id: z.string().uuid("Choose a category"),
  type: z.enum(["ITEM", "DEAL"]),
  name: z.string().trim().min(2, "Name is too short").max(80),
  section: z.string().trim().max(60).nullable(),
  tagline: z.string().trim().max(80).nullable(),
  description: z.string().trim().max(600).nullable(),
  includes: z.array(z.string().trim().min(1).max(120)).max(15),
  serving_note: z.string().trim().max(80).nullable(),
  is_spicy: z.boolean(),
  is_new: z.boolean(),
  is_featured: z.boolean(),
  is_available: z.boolean(),
  // deal hours: both empty = all day; days null = every day
  available_from: clock.nullable().default(null),
  available_until: clock.nullable().default(null),
  available_days: z.array(z.enum(DAY_KEYS)).min(1, "Pick at least one day").max(7).nullable().default(null),
  variants: z
    .array(variantSchema)
    .min(1, "Add at least one size / price")
    .max(12)
    .refine((vs) => new Set(vs.map((v) => v.label.toLowerCase())).size === vs.length, "Size labels must be different"),
})
  .refine((d) => (d.available_from == null) === (d.available_until == null), "Set both the start and the end time (or choose All day).")
  .refine((d) => d.available_from == null || d.available_from !== d.available_until, "The start and end time can't be the same.");
export type ItemInput = z.input<typeof itemSchema>;

export async function saveItem(input: ItemInput) {
  return run(async () => {
    const staff = await assertOwner();
    const data = itemSchema.parse(input);
    const supabase = await createSessionClient();
    const fields = {
      category_id: data.category_id,
      type: data.type,
      name: data.name,
      section: data.section || null,
      tagline: data.tagline || null,
      description: data.description || null,
      includes: data.includes,
      serving_note: data.serving_note || null,
      is_spicy: data.is_spicy,
      is_new: data.is_new,
      is_featured: data.is_featured,
      is_available: data.is_available,
      available_from: data.available_from,
      available_until: data.available_until,
      // every day (or no hours) is stored as null
      available_days: data.available_from && data.available_days && new Set(data.available_days).size < 7 ? [...new Set(data.available_days)] : null,
      updated_by: staff.userId,
    };

    let itemId = data.id;
    if (itemId) {
      check(await supabase.from("menu_items").update(fields).eq("id", itemId));
    } else {
      const base = slugify(data.name);
      const { data: taken } = await supabase.from("menu_items").select("slug").like("slug", `${base}%`);
      const used = new Set((taken ?? []).map((r) => r.slug));
      let slug = base;
      for (let n = 2; used.has(slug); n++) slug = `${base}-${n}`;
      const { data: last } = await supabase
        .from("menu_items")
        .select("sort_order")
        .eq("category_id", data.category_id)
        .order("sort_order", { ascending: false })
        .limit(1)
        .maybeSingle();
      const res = check(
        await supabase
          .from("menu_items")
          .insert({ ...fields, slug, sort_order: (last?.sort_order ?? 0) + 1 })
          .select("id")
          .single(),
      );
      itemId = res.data!.id as string;
    }

    // sync sizes / prices
    const { data: existing } = await supabase.from("item_variants").select("id").eq("item_id", itemId);
    const keep = new Set(data.variants.filter((v) => v.id).map((v) => v.id));
    const remove = (existing ?? []).map((r) => r.id as string).filter((id) => !keep.has(id));
    if (remove.length) check(await supabase.from("item_variants").delete().in("id", remove));
    for (const [i, v] of data.variants.entries()) {
      const row = { item_id: itemId, label: v.label, price: v.price, price_dine_in: v.price_dine_in, is_available: v.is_available, sort_order: i + 1 };
      if (v.id) check(await supabase.from("item_variants").update(row).eq("id", v.id).eq("item_id", itemId));
      else check(await supabase.from("item_variants").insert(row));
    }
    updateTag(MENU_TAG);
    return { id: itemId };
  });
}

export async function deleteItem(itemId: string) {
  return run(async () => {
    await assertOwner();
    const supabase = await createSessionClient();
    check(await supabase.from("menu_items").delete().eq("id", itemId));
    updateTag(MENU_TAG);
  });
}

export async function duplicateItem(itemId: string) {
  return run(async () => {
    await assertOwner();
    const supabase = await createSessionClient();
    const { data: item } = check(
      await supabase.from("menu_items").select("*, item_variants(*)").eq("id", itemId).single(),
    );
    const { item_variants, ...rest } = item as Record<string, unknown> & { item_variants: Record<string, unknown>[] };
    const copy = await saveItem({
      category_id: rest.category_id as string,
      type: rest.type as "ITEM" | "DEAL",
      name: `${rest.name as string} (copy)`.slice(0, 80),
      section: rest.section as string | null,
      tagline: rest.tagline as string | null,
      description: rest.description as string | null,
      includes: (rest.includes as string[]) ?? [],
      serving_note: rest.serving_note as string | null,
      is_spicy: rest.is_spicy as boolean,
      is_new: rest.is_new as boolean,
      is_featured: false,
      is_available: false, // hidden until edited
      available_from: rest.available_from as string | null,
      available_until: rest.available_until as string | null,
      available_days: rest.available_days as ItemInput["available_days"],
      variants: item_variants
        .sort((a, b) => (a.sort_order as number) - (b.sort_order as number))
        .map((v) => ({
          label: v.label as string,
          price: v.price as number,
          price_dine_in: v.price_dine_in as number | null,
          is_available: v.is_available as boolean,
        })),
    });
    if (!copy.ok) throw new Error(copy.error);
    return copy.data;
  });
}

/** Swap an item (or category) with its neighbour to reorder. */
export async function moveRow(table: "menu_items" | "categories", id: string, dir: -1 | 1) {
  return run(async () => {
    await assertOwner();
    const supabase = await createSessionClient();
    const { data: row } = check(
      await supabase.from(table).select(table === "menu_items" ? "id, sort_order, category_id" : "id, sort_order").eq("id", id).single(),
    );
    const r = row as unknown as { id: string; sort_order: number; category_id?: string };
    let q = supabase.from(table).select("id, sort_order");
    if (r.category_id) q = q.eq("category_id", r.category_id);
    const { data: siblings } = check(await q.order("sort_order").order("name"));
    const list = (siblings ?? []) as { id: string; sort_order: number }[];
    const idx = list.findIndex((x) => x.id === id);
    const other = list[idx + dir];
    if (!other) return;
    // normalise to 1..n then swap
    const order = list.map((x) => x.id);
    [order[idx], order[idx + dir]] = [order[idx + dir], order[idx]];
    for (const [i, rid] of order.entries()) {
      const want = i + 1;
      if (list.find((x) => x.id === rid)?.sort_order !== want) {
        check(await supabase.from(table).update({ sort_order: want }).eq("id", rid));
      }
    }
    updateTag(MENU_TAG);
  });
}

/* ------------------------------ home showcase ------------------------------ */

const showcaseSchema = z.object({
  slides: z
    .array(z.object({ item_id: z.string().uuid(), label: z.string().trim().max(24, "Labels can be up to 24 letters").nullable() }))
    .max(8, "Up to 8 slides")
    .refine((s) => new Set(s.map((x) => x.item_id)).size === s.length, "Each item can only be added once"),
  effect: z.enum(["fade", "slide", "zoom"]),
  seconds: z.coerce.number().int().min(2, "Choose 2 to 5 seconds").max(5, "Choose 2 to 5 seconds"),
});
export type ShowcaseInput = z.input<typeof showcaseSchema>;

/**
 * Save the home page showcase. Safe order: add/update the chosen slides first,
 * then remove the ones that were taken out, so the home page never ends up empty
 * halfway through.
 */
export async function saveShowcase(input: ShowcaseInput) {
  return run(async () => {
    const staff = await assertOwner();
    const data = showcaseSchema.parse(input);
    const supabase = await createSessionClient();
    if (data.slides.length) {
      check(
        await supabase.from("home_showcase").upsert(
          data.slides.map((s, i) => ({ item_id: s.item_id, label: s.label ? s.label.toUpperCase() : null, sort_order: i + 1 })),
          { onConflict: "item_id" },
        ),
      );
    }
    const keep = data.slides.map((s) => s.item_id);
    const del = supabase.from("home_showcase").delete();
    check(await (keep.length ? del.not("item_id", "in", `(${keep.join(",")})`) : del.not("item_id", "is", null)));
    check(
      await supabase
        .from("settings")
        .update({ showcase_effect: data.effect, showcase_seconds: data.seconds, updated_by: staff.userId })
        .eq("id", true),
    );
    updateTag(MENU_TAG);
    updateTag(SETTINGS_TAG);
  });
}

/* ------------------------------- categories ------------------------------- */

const categorySchema = z.object({
  id: z.string().uuid().optional(),
  name: z.string().trim().min(2).max(60),
  subtitle: z.string().trim().max(80).nullable(),
  description: z.string().trim().max(600).nullable(),
  is_active: z.boolean(),
});

export async function saveCategory(input: z.input<typeof categorySchema>) {
  return run(async () => {
    await assertOwner();
    const data = categorySchema.parse(input);
    const supabase = await createSessionClient();
    const fields = { name: data.name, subtitle: data.subtitle || null, description: data.description || null, is_active: data.is_active };
    if (data.id) {
      check(await supabase.from("categories").update(fields).eq("id", data.id));
    } else {
      const { data: last } = await supabase.from("categories").select("sort_order").order("sort_order", { ascending: false }).limit(1).maybeSingle();
      let slug = slugify(data.name);
      const { data: clash } = await supabase.from("categories").select("id").eq("slug", slug).maybeSingle();
      if (clash) slug = `${slug}-${Date.now().toString(36).slice(-4)}`;
      check(await supabase.from("categories").insert({ ...fields, slug, sort_order: (last?.sort_order ?? 0) + 1 }));
    }
    updateTag(MENU_TAG);
  });
}

/** Built-in sections the website relies on (timed deals go to Happy Hour Deals). */
const PROTECTED_CATEGORY_SLUGS = ["happy-hour-deals"]; // keep in step with CategoryManager

/**
 * Delete an empty category (and its photo). A category that still has items
 * can't be deleted (the database protects them): move or delete them first.
 */
export async function deleteCategory(id: string) {
  return run(async () => {
    await assertOwner();
    const categoryId = z.string().uuid().parse(id);
    const supabase = await createSessionClient();
    const { data: cat } = check(await supabase.from("categories").select("id, name, slug, image_url").eq("id", categoryId).single());
    const c = cat as { id: string; name: string; slug: string; image_url: string | null };
    if (PROTECTED_CATEGORY_SLUGS.includes(c.slug)) {
      throw new Error(`“${c.name}” is a built-in section used for timed deals, so it can't be deleted. Hide it instead.`);
    }
    const { count } = check(await supabase.from("menu_items").select("id", { count: "exact", head: true }).eq("category_id", categoryId));
    if (count) {
      throw new Error(`“${c.name}” still has ${count} item${count === 1 ? "" : "s"}. Move or delete ${count === 1 ? "it" : "them"} first.`);
    }
    check(await supabase.from("categories").delete().eq("id", categoryId));
    await deleteStoredFile(supabase, c.image_url);
    updateTag(MENU_TAG);
  });
}

/* --------------------------------- images --------------------------------- */

const BUCKET = "menu-images";
const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/avif"];
/** Photos arrive already compressed by the browser (usually 200–400 KB). */
const MAX_BYTES = 3 * 1024 * 1024;
const MAX_SIDE = 2000;
/** Files above this are re-encoded on the server as a fallback (e.g. old browsers). */
const REENCODE_ABOVE_BYTES = 1024 * 1024;

type ImageTarget = "item" | "category" | "logo" | "logo_dark" | "hero";
const IMAGE_TARGETS = ["item", "category", "logo", "logo_dark", "hero"] as const;
const isSettingsImage = (t: ImageTarget) => t === "logo" || t === "logo_dark" || t === "hero";
const isLogo = (t: ImageTarget) => t === "logo" || t === "logo_dark";

/** Where each target's photo link lives in the database. */
function imageColumn(target: ImageTarget) {
  if (target === "item") return { table: "menu_items", column: "image_url", byId: true } as const;
  if (target === "category") return { table: "categories", column: "image_url", byId: true } as const;
  if (target === "logo") return { table: "settings", column: "logo_url", byId: false } as const;
  if (target === "logo_dark") return { table: "settings", column: "logo_dark_url", byId: false } as const;
  return { table: "settings", column: "hero_image_url", byId: false } as const;
}

/** Storage path of a file in our bucket, worked out from its public link (null if it isn't ours). */
function storagePathFromUrl(url: string | null | undefined) {
  if (!url) return null;
  const marker = `/storage/v1/object/public/${BUCKET}/`;
  const i = url.indexOf(marker);
  return i === -1 ? null : decodeURIComponent(url.slice(i + marker.length).split("?")[0]);
}

async function currentImageUrl(supabase: Awaited<ReturnType<typeof createSessionClient>>, target: ImageTarget, id: string | null) {
  const { table, column, byId } = imageColumn(target);
  const q = supabase.from(table).select(column);
  const { data, error } = await (byId ? q.eq("id", id!) : q.eq("id", true)).maybeSingle();
  if (error) throw new Error(friendlyColumnError(error.message));
  return ((data as Record<string, string | null> | null)?.[column] ?? null) as string | null;
}

async function setImageUrl(
  supabase: Awaited<ReturnType<typeof createSessionClient>>,
  target: ImageTarget,
  id: string | null,
  url: string | null,
  userId: string,
) {
  const { table, column, byId } = imageColumn(target);
  const fields: Record<string, string | null> = { [column]: url };
  if (table === "menu_items") fields.updated_by = userId;
  const q = supabase.from(table).update(fields);
  const { error } = await (byId ? q.eq("id", id!) : q.eq("id", true));
  if (error) throw new Error(friendlyColumnError(error.message));
}

/** Columns added by a later database file: explain which file to run instead of the raw error. */
function friendlyColumnError(message: string) {
  if (/logo_size|logo_dark_url/.test(message)) {
    return "The database needs a quick update for this: run 07_logo_size_and_dark_logo.sql in the Supabase SQL Editor, then try again.";
  }
  return message;
}

/**
 * Logos: crop away empty (transparent or plain-colour) edges so the logo fills its space
 * in the header, then save as WebP with full-quality transparency.
 */
async function trimLogo(input: Buffer) {
  const encode = (img: Buffer) =>
    sharp(img)
      .resize({ width: 1600, height: 1600, fit: "inside", withoutEnlargement: true })
      .webp({ quality: 90, alphaQuality: 100 })
      .toBuffer();
  const upright = await sharp(input).rotate().toBuffer();
  try {
    return await encode(await sharp(upright).trim({ threshold: 12 }).toBuffer());
  } catch {
    return encode(upright); // e.g. an image of a single colour: nothing to crop
  }
}

/** Delete an old photo file from storage. Never fails the action: a leftover file is only logged. */
async function deleteStoredFile(supabase: Awaited<ReturnType<typeof createSessionClient>>, url: string | null) {
  const path = storagePathFromUrl(url);
  if (!path) return;
  const { error } = await supabase.storage.from(BUCKET).remove([path]);
  if (error) console.error(`Could not delete old photo ${path}:`, error.message);
}

/**
 * Upload a photo for a menu item / category / the logo / the home page.
 *
 * The browser has already compressed it (see lib/image-compress.ts), so the server
 * only checks it's a real image of a sensible size and stores it as-is. It only
 * re-encodes as a fallback when a file arrives uncompressed or oversized.
 * Safe replace order: save the new file, point the database at it, THEN delete the old file.
 */
export async function uploadImage(formData: FormData) {
  return run(async () => {
    const staff = await assertOwner();
    const target = z.enum(IMAGE_TARGETS).parse(formData.get("target"));
    const id = target === "item" || target === "category" ? z.string().uuid().parse(formData.get("id")) : null;
    const file = formData.get("file");
    if (!(file instanceof File) || file.size === 0) throw new Error("Choose a photo first.");
    if (!IMAGE_TYPES.includes(file.type)) throw new Error("Use a JPG, PNG or WebP photo.");
    if (file.size > MAX_BYTES) throw new Error("Photo is too big (max 3 MB). Please try again.");

    // Check it's a real image (not just a renamed file) and how big it is.
    const input = Buffer.from(await file.arrayBuffer());
    let meta: SharpMetadata;
    try {
      meta = await sharp(input).metadata();
    } catch {
      throw new Error("That file doesn't look like a valid image.");
    }
    if (!meta.width || !meta.height || !meta.format) throw new Error("That file doesn't look like a valid image.");

    let output: Buffer = input;
    let contentType = file.type;
    let ext = meta.format === "jpeg" ? "jpg" : meta.format;
    const needsFallback =
      meta.format !== "webp" ||
      Math.max(meta.width, meta.height) > MAX_SIDE ||
      file.size > REENCODE_ABOVE_BYTES ||
      (meta.orientation ?? 1) !== 1;
    if (isLogo(target)) {
      try {
        output = await trimLogo(input);
        contentType = "image/webp";
        ext = "webp";
      } catch {
        throw new Error("That file doesn't look like a valid image.");
      }
    } else if (needsFallback) {
      try {
        output = await sharp(input)
          .rotate()
          .resize({ width: 1920, height: 1920, fit: "inside", withoutEnlargement: true })
          .webp({ quality: 82 })
          .toBuffer();
        contentType = "image/webp";
        ext = "webp";
      } catch {
        throw new Error("That file doesn't look like a valid image.");
      }
    }

    const supabase = await createSessionClient();
    const oldUrl = await currentImageUrl(supabase, target, id);

    // 1. save the new file
    const path = `${target}/${id ?? "site"}-${Date.now()}.${ext}`;
    check(await supabase.storage.from(BUCKET).upload(path, output, { contentType, cacheControl: "31536000", upsert: false }));
    const url = supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;

    // 2. point the database at it (if this fails, remove the new file so nothing is left behind)
    try {
      await setImageUrl(supabase, target, id, url, staff.userId);
    } catch (e) {
      await supabase.storage.from(BUCKET).remove([path]);
      throw e;
    }

    // 3. only now delete the old file (the item is never left without a photo)
    if (oldUrl && oldUrl !== url) await deleteStoredFile(supabase, oldUrl);

    updateTag(isSettingsImage(target) ? SETTINGS_TAG : MENU_TAG);
    return { url };
  });
}

/** Remove a photo: clear it in the database, then delete the file from storage. */
export async function removeImage(target: ImageTarget, id?: string) {
  return run(async () => {
    const staff = await assertOwner();
    const t = z.enum(IMAGE_TARGETS).parse(target);
    const rowId = t === "item" || t === "category" ? z.string().uuid().parse(id) : null;
    const supabase = await createSessionClient();
    const oldUrl = await currentImageUrl(supabase, t, rowId);
    await setImageUrl(supabase, t, rowId, null, staff.userId);
    await deleteStoredFile(supabase, oldUrl);
    updateTag(isSettingsImage(t) ? SETTINGS_TAG : MENU_TAG);
  });
}

/* -------------------------------- settings -------------------------------- */

const time = z.string().regex(/^\d{2}:\d{2}$/, "Use HH:MM times");
const settingsSchema = z.object({
  cafe_name: z.string().trim().min(2).max(60),
  tagline: z.string().trim().max(80).nullable(),
  address: z.string().trim().max(200).nullable(),
  phones: z.array(z.string().trim().min(5).max(20)).max(5),
  whatsapp_number: z.string().trim().regex(/^92\d{10}$/, "WhatsApp number must look like 923491919877").nullable(),
  email: z.string().trim().email().nullable().or(z.literal("").transform(() => null)),
  social_links: z.object({
    facebook: z.string().trim().url().optional().or(z.literal("")),
    instagram: z.string().trim().url().optional().or(z.literal("")),
    x: z.string().trim().url().optional().or(z.literal("")),
    tiktok: z.string().trim().url().optional().or(z.literal("")),
  }),
  opening_hours: z.partialRecord(z.enum(["mon", "tue", "wed", "thu", "fri", "sat", "sun"]), z.object({ open: time, close: time }).nullable()),
  is_accepting_orders: z.boolean(),
  closed_message: z.string().trim().max(200).nullable(),
  // Accepts the link or Google's whole <iframe …> code and keeps only the link.
  map_embed_url: z
    .string()
    .trim()
    .nullable()
    .transform((v, ctx) => {
      if (!v) return null;
      const clean = cleanMapEmbedUrl(v);
      if (!clean) {
        ctx.addIssue({ code: "custom", message: "Paste the Google Maps “Embed a map” link or code (it contains https://www.google.com/maps/embed)" });
        return z.NEVER;
      }
      return clean;
    }),
  postal_code: z
    .string()
    .trim()
    .regex(/^[0-9A-Za-z -]{3,12}$/, "Postal code: 3–12 letters or numbers, e.g. 58180")
    .nullable()
    .or(z.literal("").transform(() => null))
    .optional(),
  announcement: z.string().trim().max(160).nullable(),
  /** Only sent when changed, so saving works before database file 07 is run. */
  logo_size: z.enum(["sm", "md", "lg", "xl"]).optional(),
});
export type SettingsInput = z.input<typeof settingsSchema>;

export async function saveSettings(input: SettingsInput) {
  return run(async () => {
    const staff = await assertOwner();
    const data = settingsSchema.parse(input);
    const social = Object.fromEntries(Object.entries(data.social_links).filter(([, v]) => v));
    const supabase = await createSessionClient();
    const { error } = await supabase
      .from("settings")
      .update({
        ...data,
        tagline: data.tagline || null,
        address: data.address || null,
        closed_message: data.closed_message || null,
        announcement: data.announcement || null,
        social_links: social,
        updated_by: staff.userId,
      })
      .eq("id", true);
    if (error) throw new Error(friendlyColumnError(error.message));
    updateTag(SETTINGS_TAG);
  });
}

/* --------------------------------- add-ons --------------------------------- */

const addOnSchema = z.object({
  id: z.string().uuid().optional(),
  group_id: z.string().uuid(),
  name: z.string().trim().min(2).max(60),
  price: money.nullable(),
  is_available: z.boolean(),
  prices: z.array(z.object({ size_label: z.string().trim().min(1).max(40), price: money })).max(12),
});

export async function saveAddOn(input: z.input<typeof addOnSchema>) {
  return run(async () => {
    await assertOwner();
    const data = addOnSchema.parse(input);
    if (data.price == null && data.prices.length === 0) throw new Error("Give a flat price or at least one per-size price.");
    const supabase = await createSessionClient();
    const fields = { group_id: data.group_id, name: data.name, price: data.price, is_available: data.is_available };
    let id = data.id;
    if (id) check(await supabase.from("add_ons").update(fields).eq("id", id));
    else id = check(await supabase.from("add_ons").insert(fields).select("id").single()).data!.id as string;
    check(await supabase.from("add_on_prices").delete().eq("add_on_id", id!));
    if (data.prices.length) {
      check(await supabase.from("add_on_prices").insert(data.prices.map((p) => ({ add_on_id: id, ...p }))));
    }
    updateTag(MENU_TAG);
  });
}

export async function deleteAddOn(id: string) {
  return run(async () => {
    await assertOwner();
    const supabase = await createSessionClient();
    check(await supabase.from("add_ons").delete().eq("id", id));
    updateTag(MENU_TAG);
  });
}

const groupSchema = z.object({
  id: z.string().uuid().optional(),
  name: z.string().trim().min(2).max(60),
  description: z.string().trim().max(200).nullable(),
  max_select: z.coerce.number().int().min(1).max(20).nullable(),
  is_active: z.boolean(),
  category_ids: z.array(z.string().uuid()),
  item_ids: z.array(z.string().uuid()),
});

export async function saveAddOnGroup(input: z.input<typeof groupSchema>) {
  return run(async () => {
    await assertOwner();
    const data = groupSchema.parse(input);
    const supabase = await createSessionClient();
    const fields = { name: data.name, description: data.description || null, max_select: data.max_select, is_active: data.is_active };
    let id = data.id;
    if (id) check(await supabase.from("add_on_groups").update(fields).eq("id", id));
    else
      id = check(
        await supabase
          .from("add_on_groups")
          .insert({ ...fields, slug: `${slugify(data.name)}-${Date.now().toString(36).slice(-4)}` })
          .select("id")
          .single(),
      ).data!.id as string;
    check(await supabase.from("add_on_group_categories").delete().eq("group_id", id!));
    check(await supabase.from("add_on_group_items").delete().eq("group_id", id!));
    if (data.category_ids.length)
      check(await supabase.from("add_on_group_categories").insert(data.category_ids.map((c) => ({ group_id: id, category_id: c }))));
    if (data.item_ids.length)
      check(await supabase.from("add_on_group_items").insert(data.item_ids.map((i) => ({ group_id: id, item_id: i }))));
    updateTag(MENU_TAG);
  });
}
