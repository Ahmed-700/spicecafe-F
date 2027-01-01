"use client";

import { useId, useState } from "react";
import { Icon, type IconName } from "@/components/Icon";
import { mobileNumber, ORDER_TYPE_LABEL, typeMobile } from "@/lib/format";
import { cleanDetails, DETAIL_MAX, type DetailField, detailLines, WRONG_PHONE } from "@/lib/order-details";
import type { OrderType } from "@/lib/types";
import { useUi } from "@/store/cart";
import { currentDetails, useOrderDetails } from "@/store/order-details";

const OPTIONS: { value: OrderType; icon: IconName }[] = [
  { value: "DELIVERY", icon: "moped" },
  { value: "TAKEAWAY", icon: "takeout_dining" },
  { value: "DINE_IN", icon: "restaurant" },
];

/** The font's own space is too thin to separate 0321 from 1234567. */
const PHONE_GAP = "tabular-nums [word-spacing:0.3em] placeholder:[word-spacing:normal]";

const inputCls =
  "w-full rounded-xl bg-surface-field px-4 py-3 font-body text-body text-text-primary ring-1 placeholder:text-text-secondary focus:outline-none focus:ring-2 focus:ring-primary-container";

/**
 * Delivery / Take Away / Dine-in, name, address and call number. Saved details show as one line with "Change".
 * The parent keeps `open` and `errors`, because its WhatsApp button checks the fields;
 * each field has data-field so that button can move the customer to the first empty one.
 */
export function OrderDetails({
  open,
  onOpen,
  errors,
}: {
  open: boolean;
  onOpen: (open: boolean) => void;
  errors: Partial<Record<DetailField, string>>;
}) {
  const id = useId();
  const details = useOrderDetails(currentDetails);
  const saved = useOrderDetails((s) => s.saved);
  const [phoneLeft, setPhoneLeft] = useState(false); // a wrong number is marked as soon as they leave the field
  const { edit, forget } = useOrderDetails.getState();

  const clearDetails = () => {
    forget();
    onOpen(true);
    useUi.getState().showToast("Your details were removed from this phone");
  };

  const footer = saved && (
    <div className="flex flex-wrap items-center justify-between gap-x-4 font-body text-caption text-text-secondary">
      <span>Saved on this phone for next time</span>
      <button type="button" onClick={clearDetails} className="min-h-11 font-label font-semibold underline underline-offset-4 hover:text-error">
        Clear my details
      </button>
    </div>
  );

  if (!open && details.type) {
    return (
      <section aria-label="Order details" className="rounded-xl bg-surface-card px-4 pb-1 pt-4 ring-1 ring-border-subtle">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="flex items-center gap-2 font-display text-body font-semibold text-text-primary">
              <Icon name={OPTIONS.find((o) => o.value === details.type)!.icon} size={20} className="shrink-0 text-primary-container" />
              {ORDER_TYPE_LABEL[details.type]}
            </p>
            {detailLines(details).map(([label, value]) => (
              <p key={label} className="mt-1 font-body text-caption text-text-secondary [overflow-wrap:anywhere]">
                <span className="sr-only">{label}: </span>
                <span className={label === "Call number" ? PHONE_GAP : undefined}>{label === "Table" ? `Table ${value}` : value}</span>
              </p>
            ))}
          </div>
          <button
            type="button"
            onClick={() => onOpen(true)}
            aria-label="Change order details"
            className="flex min-h-11 shrink-0 items-center rounded-full bg-surface-elevated px-4 font-label text-caption font-semibold text-text-primary ring-1 ring-border-subtle dark:ring-0"
          >
            Change
          </button>
        </div>
        <div className="mt-2 border-t border-border-subtle pt-1">{footer}</div>
      </section>
    );
  }

  const typePhone = (e: React.ChangeEvent<HTMLInputElement>) => {
    const input = e.currentTarget;
    const at = input.selectionStart ?? input.value.length;
    const next = typeMobile(input.value, at);
    // Delete pressed in front of the space: step over it, or the key would seem stuck
    const stuck = next.text === details.phone && (e.nativeEvent as InputEvent).inputType === "deleteContentForward";
    input.value = next.text;
    input.setSelectionRange(next.caret + Number(stuck), next.caret + Number(stuck));
    edit({ phone: next.text });
  };

  const field = (key: "name" | "address" | "phone" | "table", label: string, props: { placeholder: string; autoComplete?: string; optional?: boolean }) => {
    const error = errors[key] ?? (key === "phone" && phoneLeft && details.phone && !mobileNumber(details.phone) ? WRONG_PHONE : undefined);
    const common = {
      id: `${id}-${key}`,
      "data-field": key,
      value: details[key],
      maxLength: DETAIL_MAX[key],
      placeholder: props.placeholder,
      autoComplete: props.autoComplete ?? "off",
      required: !props.optional,
      "aria-invalid": Boolean(error),
      "aria-describedby": error ? `${id}-${key}-error` : undefined,
      onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => edit({ [key]: e.target.value }),
      onBlur: () => {
        edit({ [key]: cleanDetails(details)[key] });
        if (key === "phone") setPhoneLeft(true);
      },
      className: `${inputCls} ${error ? "ring-error" : "ring-border-subtle"}`,
    };
    return (
      <div className="flex flex-col gap-2">
        <label htmlFor={common.id} className="font-label text-caption font-semibold text-text-secondary">
          {label}
          {props.optional && " (optional)"}
        </label>
        {key === "address" ? <textarea rows={2} {...common} /> : key === "phone" ? <input type="tel" {...common} onChange={typePhone} className={`${common.className} ${PHONE_GAP}`} /> : <input type="text" {...common} />}
        {error && (
          <p id={`${id}-${key}-error`} className="font-body text-caption text-error">
            {error}
          </p>
        )}
      </div>
    );
  };

  return (
    <section aria-labelledby={`${id}-title`} className={`rounded-xl bg-surface-card px-4 pt-4 ring-1 ring-border-subtle ${saved ? "pb-1" : "pb-4"}`}>
      <h3 id={`${id}-title`} className="font-display text-body font-semibold text-text-primary">
        Order details
      </h3>
      <fieldset className="mt-4" aria-describedby={errors.type ? `${id}-type-error` : undefined}>
        <legend className="sr-only">How would you like your order?</legend>
        <div className="grid grid-cols-3 gap-2">
          {OPTIONS.map((o, i) => {
            const active = details.type === o.value;
            return (
              <label
                key={o.value}
                className={`flex min-h-16 cursor-pointer flex-col items-center justify-center gap-1 rounded-xl px-1 py-2 text-center font-label text-caption font-semibold ring-1 transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-primary-container ${
                  active
                    ? "bg-chili-subtle text-text-primary ring-primary-container"
                    : `text-text-secondary hover:ring-border-interactive ${errors.type ? "ring-error" : "ring-border-subtle"}`
                }`}
              >
                <input
                  type="radio"
                  name={`${id}-type`}
                  data-field={i === 0 ? "type" : undefined}
                  className="sr-only"
                  checked={active}
                  onChange={() => edit({ type: o.value })}
                />
                <Icon name={o.icon} size={22} />
                {ORDER_TYPE_LABEL[o.value]}
              </label>
            );
          })}
        </div>
        {errors.type && (
          <p id={`${id}-type-error`} className="mt-2 font-body text-caption text-error">
            {errors.type}
          </p>
        )}
      </fieldset>

      {details.type && (
        <div key={details.type} className="anim-pop mt-4 flex flex-col gap-4">
          {field("name", "Your name", { placeholder: "e.g. Ali", autoComplete: "name" })}
          {details.type === "DELIVERY" && (
            <>
              {field("address", "Delivery address", { placeholder: "House, street, area or nearby landmark", autoComplete: "street-address" })}
              {field("phone", "SIM call number", { placeholder: "e.g. 0321 1234567", autoComplete: "tel" })}
            </>
          )}
          {details.type === "DINE_IN" && field("table", "Table number", { placeholder: "e.g. 4", optional: true })}
        </div>
      )}
      {footer && <div className="mt-4 border-t border-border-subtle pt-1">{footer}</div>}
    </section>
  );
}
