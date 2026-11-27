import { redirect } from "next/navigation";

// The admin panel opens on Menu Items (there is no dashboard: orders come in on WhatsApp).
export default function AdminHome() {
  redirect("/admin/menu");
}
