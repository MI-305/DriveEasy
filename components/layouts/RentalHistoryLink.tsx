import Link from "next/link";
import { buttonStyles } from "@/components/layouts/styles";

/**
 * The customer's "Rental History" button. It turns red and says how many of their
 * rentals are late when any are past their return date.
 */
export function RentalHistoryLink({ late = 0 }: { late?: number }) {
  const hasLate = late > 0;
  const summary = hasLate
    ? `${late} rental${late === 1 ? " is" : "s are"} past the return date`
    : "Your past and current rentals";

  return (
    <Link
      href="/customer/rental-history"
      title={summary}
      aria-label={`Rental history: ${summary}`}
      className={`inline-flex items-center gap-2 ${hasLate ? buttonStyles.danger : buttonStyles.back}`}
    >
      {hasLate && <LateIcon />}
      RENTAL HISTORY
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
