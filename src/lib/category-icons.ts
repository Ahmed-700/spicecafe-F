import type { IconName } from "@/components/Icon";

/** Icon shown on placeholder tiles until a real photo is uploaded. */
const BY_SLUG: Record<string, IconName> = {
  appetizers: "tapas",
  fries: "fastfood",
  pasta: "ramen_dining",
  "paratha-rolls": "bakery_dining",
  shawarma: "kebab_dining",
  burgers: "lunch_dining",
  "spices-special-rolls": "bakery_dining",
  sandwiches: "breakfast_dining",
  "special-platters": "set_meal",
  "traditional-pizzas": "local_pizza",
  "signature-pizzas": "local_pizza",
  "new-launches": "fiber_new",
  "burger-deals": "lunch_dining",
  "crunchy-deals": "whatshot",
  "pizza-deals": "local_pizza",
  "family-deals": "family_restroom",
  extras: "add_circle",
};

export function categoryIcon(slug: string | undefined): IconName {
  return (slug && BY_SLUG[slug]) || "restaurant";
}
