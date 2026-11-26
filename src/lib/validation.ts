import { z } from "zod";
import { normalizePhone } from "./format";

const uuid = z.string().uuid();

export const phoneSchema = z
  .string()
  .trim()
  .refine((v) => normalizePhone(v) !== null, "Enter a valid mobile number, e.g. 03XXXXXXXXX")
  .transform((v) => normalizePhone(v)!);

export const cartLineSchema = z.object({
  variant_id: uuid,
  quantity: z.number().int().min(1).max(50),
  add_on_ids: z.array(uuid).max(20).default([]),
  notes: z.string().trim().max(200).optional().default(""),
});

const base = {
  customer_name: z.string().trim().min(2, "Please enter your name").max(80),
  customer_phone: phoneSchema,
  notes: z.string().trim().max(500).optional().default(""),
  items: z.array(cartLineSchema).min(1, "Your cart is empty").max(50),
  /** honeypot: real customers never fill this hidden field */
  website: z.string().max(0, "Bot detected").optional().default(""),
};

export const checkoutSchema = z.discriminatedUnion("order_type", [
  z.object({
    ...base,
    order_type: z.literal("DELIVERY"),
    address: z.string().trim().min(5, "Please enter your full delivery address").max(300),
    area: z.string().trim().max(100).optional().default(""),
    landmark: z.string().trim().max(150).optional().default(""),
    payment_method: z.literal("COD").default("COD"),
  }),
  z.object({
    ...base,
    order_type: z.literal("TAKEAWAY"),
    pickup_time: z.string().datetime({ offset: true }).nullable().optional(),
    payment_method: z.enum(["PAY_AT_COUNTER", "COD"]).default("PAY_AT_COUNTER"),
  }),
  z.object({
    ...base,
    order_type: z.literal("DINE_IN"),
    table_number: z.string().trim().max(20).optional().default(""),
    payment_method: z.enum(["PAY_AT_COUNTER", "COD"]).default("PAY_AT_COUNTER"),
  }),
]);

export type CheckoutInput = z.input<typeof checkoutSchema>;

export const trackSchema = z.object({
  order_number: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^SC-\d{6}-\d{4}$/, "Order numbers look like SC-261126-0042"),
  phone: phoneSchema,
});
