import Image from "next/image";
import { Icon } from "@/components/Icon";
import { categoryIcon } from "@/lib/category-icons";

/**
 * Food photo, or an on-brand placeholder tile (category icon on a warm dark
 * gradient) until the owner uploads a real photo in the admin panel.
 */
export function FoodImage({
  src,
  alt,
  categorySlug,
  sizes,
  priority = false,
  className = "",
  iconSize = 56,
}: {
  src: string | null | undefined;
  alt: string;
  categorySlug?: string;
  sizes: string;
  priority?: boolean;
  className?: string;
  iconSize?: number;
}) {
  if (src) {
    return (
      <Image
        src={src}
        alt={alt}
        fill
        sizes={sizes}
        priority={priority}
        className={`object-cover ${className}`}
      />
    );
  }
  return (
    <div
      role="img"
      aria-label={`${alt} (photo coming soon)`}
      className={`food-placeholder absolute inset-0 flex items-center justify-center ${className}`}
    >
      <Icon name={categoryIcon(categorySlug)} size={iconSize} className="text-placeholder-icon drop-shadow-[0_2px_4px_rgba(217,119,6,0.15)] dark:drop-shadow-[0_0_18px_rgba(255,69,69,0.35)]" />
    </div>
  );
}
