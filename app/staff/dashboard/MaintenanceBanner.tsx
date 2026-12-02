import { readMaintenanceAlerts, type MaintenanceAlert } from "@/app/lib/cars";
import { daysBetween, timestampToLocalDate, todayLocal } from "@/app/lib/rental-status";
import { requireStaff } from "@/app/lib/staffAuth";

const MAX_SHOWN = 3;

/**
 * Staff dashboard banner listing the cars flagged for maintenance (immediate first).
 * Shows nothing when no car is flagged. The Maintenance Alerts button stays the way
 * into the full page, so the banner has no link of its own.
 * Use inside <Suspense fallback={null}>.
 */
export default async function MaintenanceBanner() {
  await requireStaff(); // staff only; reading the cookie also makes the list fresh on every visit
  const alerts = await readMaintenanceAlerts();
  if (alerts.length === 0) return null;

  const anyImmediate = alerts.some((alert) => alert.immediate);
  const shown = alerts.slice(0, MAX_SHOWN);
  const more = alerts.length - shown.length;
  const today = todayLocal();

  return (
    <section
      aria-labelledby="maintenance-banner-title"
      className={`border-l-4 ${
        anyImmediate ? "bg-red-950/50 border-red-500" : "bg-amber-950/40 border-amber-400"
      } px-5 py-4 text-white flex flex-col gap-3 shadow-xl`}
    >
      <h2 id="maintenance-banner-title" className="flex items-center gap-2 text-xl font-bold">
        <WarningIcon className={anyImmediate ? "text-red-400" : "text-amber-300"} />
        Maintenance alerts ({alerts.length})
      </h2>

      <ul className="flex flex-col gap-2">
        {shown.map((alert) => (
          <AlertRow key={alert.carId} alert={alert} today={today} />
        ))}
      </ul>

      {more > 0 && <p className="text-white/60">+{more} more on the Maintenance Alerts page</p>}
    </section>
  );
}

function AlertRow({ alert, today }: { alert: MaintenanceAlert; today: string }) {
  return (
    <li className="flex flex-wrap items-center gap-x-3 gap-y-1">
      <span
        className={`px-2 py-0.5 text-sm font-semibold rounded-md ${
          alert.immediate ? "bg-red-600/40 text-red-100" : "bg-amber-600/40 text-amber-100"
        }`}
      >
        {alert.immediate ? "Immediate" : "Non-immediate"}
      </span>
      <span className="font-semibold">{alert.carTitle}</span>
      <span className="text-white/60">
        · {alert.reason} · {flaggedLabel(alert.flaggedAt, today)}
      </span>
    </li>
  );
}

/** "flagged today", "flagged yesterday", "flagged 3 days ago" (Toronto days). */
function flaggedLabel(flaggedAt: string, today: string): string {
  const days = daysBetween(timestampToLocalDate(new Date(flaggedAt)), today);
  if (days <= 0) return "flagged today";
  if (days === 1) return "flagged yesterday";
  return `flagged ${days} days ago`;
}

function WarningIcon({ className }: { className: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`h-6 w-6 shrink-0 ${className}`}
    >
      <path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z" />
      <path d="M12 9v4" />
      <path d="M12 17h.01" />
    </svg>
  );
}
