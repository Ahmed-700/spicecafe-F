import { DAYS, DAY_LABEL, describeDay, hoursConfigured } from "@/lib/hours";
import type { Settings } from "@/lib/types";

export function HoursTable({ settings }: { settings: Settings }) {
  if (!hoursConfigured(settings.opening_hours)) {
    return (
      <p className="font-body text-body-md text-text-secondary">
        Opening hours coming soon. Call or WhatsApp us to check if we&apos;re open.
      </p>
    );
  }
  return (
    <table className="w-full font-body text-body-md">
      <caption className="mb-2 text-left font-label text-label-md uppercase text-text-secondary">Opening hours</caption>
      <tbody>
        {DAYS.map((d) => (
          <tr key={d} className="border-t border-border-subtle">
            <th scope="row" className="py-1.5 text-left font-normal text-text-secondary">
              {DAY_LABEL[d]}
            </th>
            <td className="py-1.5 text-right text-text-primary">{describeDay(settings.opening_hours[d])}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
