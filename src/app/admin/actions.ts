"use server";

import { updateTag } from "next/cache";
import sharp from "sharp";
import { z } from "zod";
import { assertOwner, assertStaff, STAFF_TAG } from "@/lib/auth";
import { MENU_TAG, SETTINGS_TAG } from "@/lib/menu";
import { createServiceClient } from "@/lib/supabase/admin";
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
  variants: z
    .array(variantSchema)
    .min(1, "Add at least one size / price")
    .max(12)
    .refine((vs) => new Set(vs.map((v) => v.label.toLowerCase())).size === vs.length, "Size labels must be different"),
});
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

/* --------------------------------- images --------------------------------- */

const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/avif"];
const MAX_BYTES = 5 * 1024 * 1024;

/**
 * Upload a photo for a menu item / category / the logo / the hero banner.
 * Validates type + size, re-encodes with sharp (strips metadata, max 1600px, WebP).
 */
export async function uploadImage(formData: FormData) {
  return run(async () => {
    const staff = await assertOwner();
    const target = z.enum(["item", "category", "logo", "hero"]).parse(formData.get("target"));
    const id = target === "item" || target === "category" ? z.string().uuid().parse(formData.get("id")) : null;
    const file = formData.get("file");
    if (!(file instanceof File) || file.size === 0) throw new Error("Choose a photo first.");
    if (!IMAGE_TYPES.includes(file.type)) throw new Error("Use a JPG, PNG, WebP or AVIF photo.");
    if (file.size > MAX_BYTES) throw new Error("Photo is too big (max 5 MB).");

    let output: Buffer;
    try {
      output = await sharp(Buffer.from(await file.arrayBuffer()))
        .rotate()
        .resize({ width: 1600, height: 1600, fit: "inside", withoutEnlargement: true })
        .webp({ quality: 82 })
        .toBuffer();
    } catch {
      throw new Error("That file doesn't look like a valid image.");
    }

    const supabase = await createSessionClient();
    const path = `${target}/${id ?? "site"}-${Date.now()}.webp`;
    check(await supabase.storage.from("menu-images").upload(path, output, { contentType: "image/webp", cacheControl: "31536000", upsert: false }));
    const url = supabase.storage.from("menu-images").getPublicUrl(path).data.publicUrl;

    if (target === "item") check(await supabase.from("menu_items").update({ image_url: url, updated_by: staff.userId }).eq("id", id!));
    if (target === "category") check(await supabase.from("categories").update({ image_url: url }).eq("id", id!));
    if (target === "logo") check(await supabase.from("settings").update({ logo_url: url }).eq("id", true));
    if (target === "hero") check(await supabase.from("settings").update({ hero_image_url: url }).eq("id", true));
    updateTag(target === "logo" || target === "hero" ? SETTINGS_TAG : MENU_TAG);
    return { url };
  });
}

export async function removeImage(target: "item" | "category" | "logo" | "hero", id?: string) {
  return run(async () => {
    await assertOwner();
    const supabase = await createSessionClient();
    if (target === "item") check(await supabase.from("menu_items").update({ image_url: null }).eq("id", z.string().uuid().parse(id)));
    if (target === "category") check(await supabase.from("categories").update({ image_url: null }).eq("id", z.string().uuid().parse(id)));
    if (target === "logo") check(await supabase.from("settings").update({ logo_url: null }).eq("id", true));
    if (target === "hero") check(await supabase.from("settings").update({ hero_image_url: null }).eq("id", true));
    updateTag(target === "logo" || target === "hero" ? SETTINGS_TAG : MENU_TAG);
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
  delivery_fee: money,
  free_delivery_above: money.nullable(),
  minimum_order: money,
  prep_minutes: z.coerce.number().int().min(0).max(300).nullable(),
  delivery_minutes: z.coerce.number().int().min(0).max(300).nullable(),
  delivery_areas: z.string().trim().max(300).nullable(),
  map_embed_url: z
    .string()
    .trim()
    .regex(/^https:\/\/(www\.)?google\.com\/maps\/embed/, "Paste the Google Maps “Embed a map” link (starts with https://www.google.com/maps/embed)")
    .nullable()
    .or(z.literal("").transform(() => null)),
  announcement: z.string().trim().max(160).nullable(),
});
export type SettingsInput = z.input<typeof settingsSchema>;

export async function saveSettings(input: SettingsInput) {
  return run(async () => {
    const staff = await assertOwner();
    const data = settingsSchema.parse(input);
    const social = Object.fromEntries(Object.entries(data.social_links).filter(([, v]) => v));
    const supabase = await createSessionClient();
    check(
      await supabase
        .from("settings")
        .update({
          ...data,
          tagline: data.tagline || null,
          address: data.address || null,
          closed_message: data.closed_message || null,
          delivery_areas: data.delivery_areas || null,
          announcement: data.announcement || null,
          social_links: social,
          updated_by: staff.userId,
        })
        .eq("id", true),
    );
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

/* ---------------------------------- staff ---------------------------------- */

const newStaffSchema = z.object({
  name: z.string().trim().min(2).max(60),
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(8, "Password must be at least 8 characters").max(72),
  role: z.enum(["OWNER", "STAFF"]),
});

export async function createStaff(input: z.input<typeof newStaffSchema>) {
  return run(async () => {
    await assertOwner();
    const data = newStaffSchema.parse(input);
    const admin = createServiceClient();
    const { data: created, error } = await admin.auth.admin.createUser({
      email: data.email,
      password: data.password,
      email_confirm: true,
      user_metadata: { name: data.name },
    });
    if (error || !created.user) throw new Error(error?.message ?? "Could not create the login.");
    const res = await admin
      .from("staff_members")
      .insert({ user_id: created.user.id, name: data.name, email: data.email, role: data.role, is_active: true });
    if (res.error) {
      await admin.auth.admin.deleteUser(created.user.id);
      throw new Error(res.error.message);
    }
    updateTag(STAFF_TAG);
  });
}

export async function updateStaff(userId: string, patch: { role?: "OWNER" | "STAFF"; is_active?: boolean }) {
  return run(async () => {
    const me = await assertOwner();
    if (userId === me.userId) throw new Error("You can't change your own role or disable yourself.");
    const supabase = await createSessionClient();
    const fields = z.object({ role: z.enum(["OWNER", "STAFF"]).optional(), is_active: z.boolean().optional() }).parse(patch);
    // A disabled account loses access on its next request: both the app (getStaff) and
    // the database (is_staff / is_owner) check is_active every time.
    check(await supabase.from("staff_members").update(fields).eq("user_id", userId));
    updateTag(STAFF_TAG);
  });
}

export async function resetStaffPassword(userId: string, password: string) {
  return run(async () => {
    await assertOwner();
    const pw = z.string().min(8, "Password must be at least 8 characters").max(72).parse(password);
    const { error } = await createServiceClient().auth.admin.updateUserById(userId, { password: pw });
    if (error) throw new Error(error.message);
  });
}
