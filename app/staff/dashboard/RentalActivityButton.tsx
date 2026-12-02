import Link from "next/link";
import { countLateReturns } from "@/app/lib/rentals";
import { requireStaff } from "@/app/lib/staffAuth";

/**
 * The "Rental Activity" button. It turns red and says how many cars are late
 * when any rental is past its return date. Use inside <Suspense fallback={<RentalActivityLink />}>.
 */
export default async function RentalActivityButton() {
  await requireStaff(); // staff only; reading the cookie also makes the count fresh on every visit
  const late = await countLateReturns();
  return <RentalActivityLink late={late} />;
}

/** The button itself. With no `late` count (while loading) it shows as the normal blue button. */
export function RentalActivityLink({ late = 0 }: { late?: number }) {
  const hasLate = late > 0;
  const summary = hasLate ? `${late} late return${late === 1 ? "" : "s"}` : "No late returns";

  return (
    <Link
      href="/staff/rental-activity"
      title={summary}
      aria-label={`Rental activity: ${summary}`}
      className={`inline-flex items-center gap-2 px-6 py-3 text-white font-semibold rounded-lg ${
        hasLate ? "bg-red-600 hover:bg-red-500" : "bg-sky-600 hover:bg-sky-500"
      }`}
    >
      {hasLate && <LateIcon />}
      RENTAL ACTIVITY
      {hasLate && <span aria-hidden="true"> · {late} LATE</span>}
    </Link>
  );
}

/** Clock with an exclamation mark. */
function LateIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-5 w-5 shrink-0"
    >
      <path d="M20.94 13.06A9 9 0 1 0 13 20.94" />
      <path d="M12 7v5l2 2" />
      <path d="M19 16v3" />
      <path d="M19 22h.01" />
    </svg>
  );
}
