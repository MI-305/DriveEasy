import { Suspense } from "react";
import Link from "next/link";
import { requireStaff } from "@/app/lib/staffAuth";
import { readRentalHistory, type RentalRow } from "@/app/lib/rentals";
import { formatShortDate } from "@/app/lib/rental-status";
import TopBar, { TopBarSkeleton } from "@/components/layouts/TopBar";
import MarkReturnedButton from "./MarkReturnedButton";

const PAGE_PATH = "/staff/rental-activity";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;
type Filter = "all" | RentalRow["status"];

const FILTERS: { key: Filter; label: string }[] = [
  { key: "all", label: "All" },
  { key: "late", label: "Late" },
  { key: "rented", label: "Rented" },
  { key: "returned", label: "Returned" },
];

// One color per status, kept away from the amber (maintenance) and emerald (available) used elsewhere.
const BADGE: Record<RentalRow["status"], string> = {
  late: "bg-red-600/25 text-red-200",
  rented: "bg-sky-600/25 text-sky-200",
  returned: "bg-white/10 text-white/60",
};

const COUNT_CARD: Record<RentalRow["status"], string> = {
  late: "bg-red-600/20 border-red-500/60 text-red-100",
  rented: "bg-sky-600/20 border-sky-500/60 text-sky-100",
  returned: "bg-white/10 border-white/20 text-white",
};

const COUNT_LABEL: Record<RentalRow["status"], string> = {
  late: "Late",
  rented: "Currently rented",
  returned: "Returned",
};

const ROW_GRID = "grid grid-cols-1 gap-2 md:grid-cols-[1.4fr_1fr_1.3fr_auto] md:gap-4 md:items-center";

export default function StaffRentalHistoryPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <div className="min-h-screen w-full bg-gradient-to-br from-indigo-900 via-slate-800 to-blue-900">
      <Suspense fallback={<TopBarSkeleton />}>
        <StaffTopBar />
      </Suspense>

      <div className="w-full flex flex-col items-center py-10 px-4">
        <main className="w-full max-w-5xl flex flex-col gap-8">
          <div className="flex items-center justify-between">
            <h1 className="text-5xl font-extrabold tracking-tight text-white">Rental Activity</h1>
            <div className="flex gap-3">
              <Link href="/staff/dashboard" className="px-6 py-3 bg-white/20 text-white font-semibold rounded-lg hover:bg-white/30">
                BACK
              </Link>
            </div>
          </div>

          <Suspense fallback={<p className="text-white/70 text-lg">Loading rentals…</p>}>
            <RentalHistory searchParams={searchParams} />
          </Suspense>
        </main>
      </div>
    </div>
  );
}

async function StaffTopBar() {
  const staff = await requireStaff();

  return <TopBar role="staff" name={staff.username} email={staff.email} />;
}

async function RentalHistory({ searchParams }: { searchParams: SearchParams }) {
  await requireStaff(); // staff only; also makes the page load fresh on every visit

  const params = await searchParams;
  const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value) ?? "";
  const requested = first(params.status);
  const filter: Filter = FILTERS.some((f) => f.key === requested) ? (requested as Filter) : "all";
  const query = first(params.q).trim();
  const needle = query.toLowerCase();

  const rentals = await readRentalHistory();
  const counts = {
    late: rentals.filter((r) => r.status === "late").length,
    rented: rentals.filter((r) => r.status === "rented").length,
    returned: rentals.filter((r) => r.status === "returned").length,
  };
  const shown = rentals.filter(
    (r) =>
      (filter === "all" || r.status === filter) &&
      (!needle || r.customer.toLowerCase().includes(needle) || r.carTitle.toLowerCase().includes(needle))
  );

  // Keeps the search when switching tabs, and the tab when searching.
  const hrefFor = (key: Filter) => {
    const p = new URLSearchParams();
    if (key !== "all") p.set("status", key);
    if (query) p.set("q", query);
    const qs = p.toString();
    return qs ? `${PAGE_PATH}?${qs}` : PAGE_PATH;
  };

  const pdfHref = `${PAGE_PATH}/pdf${hrefFor(filter).slice(PAGE_PATH.length)}`;

  return (
    <section className="flex flex-col gap-6 text-white">
      {/* Counts (click one to filter) */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {(["late", "rented", "returned"] as const).map((key) => (
          <Link
            key={key}
            href={hrefFor(key)}
            className={`rounded-xl border-2 p-5 shadow-xl hover:brightness-125 ${COUNT_CARD[key]} ${filter === key ? "ring-2 ring-white" : ""}`}
          >
            <p className="text-lg font-semibold">{COUNT_LABEL[key]}</p>
            <p className="text-4xl font-extrabold">{counts[key]}</p>
          </Link>
        ))}
      </div>

      {/* Tabs + search */}
      <div className="flex flex-wrap items-center gap-3">
        {FILTERS.map(({ key, label }) => (
          <Link
            key={key}
            href={hrefFor(key)}
            aria-current={filter === key ? "page" : undefined}
            className={`px-5 py-2 rounded-lg font-semibold ${
              filter === key ? "bg-white text-slate-900" : "bg-white/10 hover:bg-white/20"
            }`}
          >
            {label}
          </Link>
        ))}

        <form action={PAGE_PATH} method="get" className="ml-auto flex gap-2">
          {filter !== "all" && <input type="hidden" name="status" value={filter} />}
          <input
            type="search"
            name="q"
            defaultValue={query}
            placeholder="Search customer or car"
            className="w-64 px-4 py-2 rounded-lg bg-black/40 border border-white/20 text-white placeholder-white/40 focus:outline-none focus:border-indigo-500"
          />
          <button type="submit" className="px-5 py-2 rounded-lg font-semibold bg-indigo-600 hover:bg-indigo-500">
            SEARCH
          </button>
        </form>
        <a
          href={pdfHref}
          className="inline-flex items-center gap-2 px-5 py-2 rounded-lg font-semibold bg-white/10 hover:bg-white/20"
        >
        <DownloadIcon />
          DOWNLOAD PDF
        </a>
      </div>

      {/* List */}
      <div className="bg-white/10 border-3 border-black rounded-xl shadow-xl overflow-hidden">
        <div className={`hidden md:grid ${ROW_GRID} px-5 py-3 text-sm font-semibold uppercase tracking-wide text-white/60 border-b border-white/10`}>
          <span>Car</span>
          <span>Customer</span>
          <span>Dates</span>
          <span className="text-right">Status</span>
        </div>

        {shown.length === 0 ? (
          <p className="px-5 py-10 text-center text-lg text-white/70">
            {rentals.length === 0
              ? "No rentals yet. They appear here once customers confirm a booking."
              : query
                ? `No rentals match "${query}".`
                : `No ${filter === "all" ? "" : `${filter} `}rentals.`}
          </p>
        ) : (
          <ul>
            {shown.map((rental) => (
              <RentalItem key={rental.id} rental={rental} />
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}

function RentalItem({ rental }: { rental: RentalRow }) {
  const late = rental.status === "late";
  const returned = rental.status === "returned";

  return (
    <li
      className={`${ROW_GRID} px-5 py-4 border-b border-white/10 last:border-b-0 ${
        late ? "border-l-4 border-l-red-500 bg-red-950/20" : ""
      } ${returned ? "text-white/60" : ""}`}
    >
      <div>
        <p className={`text-lg font-bold ${returned ? "" : "text-white"}`}>{rental.carTitle}</p>
        <p className="text-sm text-white/60">{rental.route}</p>
      </div>

      <p>
        <span className="md:hidden text-white/50">Customer: </span>
        {rental.customer}
      </p>

      <div>
        <p>
          {formatShortDate(rental.pickupDate)} → {formatShortDate(rental.dueDate)}
        </p>
        <p className={`text-sm ${late ? "text-red-300 font-semibold" : "text-white/60"}`}>{rental.detail}</p>
      </div>

      <div className="flex flex-wrap items-center gap-3 md:justify-end">
        <div className="flex flex-col items-start md:items-end gap-1">
          <span className={`px-3 py-1 text-sm font-semibold rounded-md ${BADGE[rental.status]}`}>
            {late ? `Late · ${rental.daysLate} day${rental.daysLate === 1 ? "" : "s"}` : returned ? "Returned" : "Rented"}
          </span>
          <span className="text-sm text-white/60">${rental.totalPrice.toFixed(2)}</span>
        </div>

        {!returned && <MarkReturnedButton bookingId={rental.id} carTitle={rental.carTitle} />}
      </div>
    </li>
  );
}

function DownloadIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5}
      strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4">
      <path d="M12 4v11" />
      <path d="m7 10 5 5 5-5" />
      <path d="M5 20h14" />
    </svg>
  );
}