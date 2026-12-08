// Shapes of the data the site works with (mirrors supabase/01_schema.sql in the spices-cafe-supabase repo).

export type ItemType = "ITEM" | "DEAL";
export type OrderType = "DELIVERY" | "TAKEAWAY" | "DINE_IN";
export type OrderStatus =
  | "PENDING"
  | "CONFIRMED"
  | "PREPARING"
  | "READY"
  | "OUT_FOR_DELIVERY"
  | "COMPLETED"
  | "CANCELLED";
export type PaymentMethod = "COD" | "PAY_AT_COUNTER";
export type StaffRole = "OWNER" | "STAFF";

export type Variant = {
  id: string;
  label: string;
  price: number;
  price_dine_in: number | null;
  sort_order: number;
  is_available: boolean;
};

export type MenuItem = {
  id: string;
  category_id: string;
  type: ItemType;
  name: string;
  slug: string;
  section: string | null;
  tagline: string | null;
  description: string | null;
  includes: string[];
  serving_note: string | null;
  image_url: string | null;
  is_spicy: boolean;
  is_new: boolean;
  is_featured: boolean;
  is_available: boolean;
  sort_order: number;
  /** Deal hours (cafe time, "HH:MM[:SS]"); both null = available all day. */
  available_from: string | null;
  available_until: string | null;
  /** Days the window starts on; null = every day. */
  available_days: string[] | null;
  variants: Variant[];
};

export type Category = {
  id: string;
  name: string;
  slug: string;
  subtitle: string | null;
  description: string | null;
  image_url: string | null;
  sort_order: number;
  is_active: boolean;
  items: MenuItem[];
};

export type AddOn = {
  id: string;
  group_id: string;
  name: string;
  /** flat price; null = priced per size via `prices` */
  price: number | null;
  sort_order: number;
  is_available: boolean;
  prices: { size_label: string; price: number }[];
};

export type AddOnGroup = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  min_select: number;
  max_select: number | null;
  sort_order: number;
  is_active: boolean;
  add_ons: AddOn[];
  category_ids: string[];
  item_ids: string[];
};

export type DayHours = { open: string; close: string } | null;
export type OpeningHours = Partial<Record<"mon" | "tue" | "wed" | "thu" | "fri" | "sat" | "sun", DayHours>>;

export type Settings = {
  cafe_name: string;
  tagline: string | null;
  address: string | null;
  phones: string[];
  whatsapp_number: string | null;
  email: string | null;
  social_links: { facebook?: string; instagram?: string; x?: string; tiktok?: string };
  opening_hours: OpeningHours;
  timezone: string;
  is_accepting_orders: boolean;
  closed_message: string | null;
  delivery_fee: number;
  free_delivery_above: number | null;
  minimum_order: number;
  prep_minutes: number | null;
  delivery_minutes: number | null;
  delivery_areas: string | null;
  map_embed_url: string | null;
  announcement: string | null;
  logo_url: string | null;
  hero_image_url: string | null;
  /** Logo height in the website header (database file 07; missing = "md"). */
  logo_size?: LogoSize;
  /** Optional logo for dark mode (database file 07). Empty = the normal logo with a light outline. */
  logo_dark_url?: string | null;
  /** Optional postal code for the address (Google business info). */
  postal_code: string | null;
  /** Home page showcase animation and seconds per slide. */
  showcase_effect: ShowcaseEffect;
  showcase_seconds: number;
  /** When the settings row last changed (set by the database). */
  updated_at?: string | null;
};

export type ShowcaseEffect = "fade" | "slide" | "zoom";

export type LogoSize = "sm" | "md" | "lg" | "xl";

/** One slide of the home page showcase (as stored). */
export type ShowcaseRow = { item_id: string; label: string | null; sort_order: number };

export type Menu = {
  categories: Category[];
  addOnGroups: AddOnGroup[];
};

/** What the tracking RPC (get_order_by_token) returns. */
export type TrackedOrder = {
  order_number: string;
  status: OrderStatus;
  order_type: OrderType;
  customer_name: string;
  customer_phone: string;
  address: string | null;
  area: string | null;
  landmark: string | null;
  table_number: string | null;
  pickup_time: string | null;
  notes: string | null;
  subtotal: number;
  delivery_fee: number;
  discount: number;
  total: number;
  payment_method: PaymentMethod;
  payment_status: string;
  cancel_reason: string | null;
  created_at: string;
  items: {
    name: string;
    variant: string;
    quantity: number;
    unit_price: number;
    add_ons: { name: string; price: number }[];
    notes: string | null;
    line_total: number;
  }[];
  timeline: { status: OrderStatus; at: string }[];
};
