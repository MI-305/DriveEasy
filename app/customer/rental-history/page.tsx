import { Suspense } from "react";
import Link from "next/link";
import { requireCustomer } from "@/app/lib/customerAuth";
import { readCustomerRentals, type CustomerRental } from "@/app/lib/rentals";
import { formatShortDate } from "@/app/lib/rental-status";
import { buttonStyles } from "@/components/layouts/styles";
import TopBar, { TopBarSkeleton } from "@/components/layouts/TopBar";

const pageBg = "min-h-screen w-full bg-gradient-to-br from-indigo-900 via-slate-800 to-blue-900 text-white";

// One color per status. Sky matches "Rented" on the staff page.
const BADGE: Record<CustomerRental["status"], { label: string; className: string }> = {
  active: { label: "Active", className: "bg-sky-600/25 text-sky-200" },
  upcoming: { label: "Upcoming", className: "bg-violet-600/25 text-violet-200" },
  completed: { label: "Completed", className: "bg-white/10 text-white/70" },
  cancelled: { label: "Cancelled", className: "bg-red-600/20 text-red-200" },
};

export default function CustomerRentalHistoryPage() {
  return (
    <div className={pageBg}>
      <Suspense fallback={<TopBarSkeleton />}>
        <CustomerTopBar />
      </Suspense>

      <div className="px-6 py-10">
        <main className="mx-auto w-full max-w-5xl flex flex-col gap-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <h1 className="text-4xl font-extrabold tracking-tight">Rental History</h1>
            <div className="flex items-center gap-3">
              <a
                href="/customer/rental-history/pdf"
                className={`${buttonStyles.back} inline-flex items-center gap-2`}
              >
                <DownloadIcon />
                DOWNLOAD PDF
              </a>
              <Link href="/customer/dashboard" className={buttonStyles.back}>
                SEARCH CARS
              </Link>
            </div>
          </div>

          <Suspense fallback={<p className="text-white/70 text-lg">Loading your rentals…</p>}>
            <RentalSections />
          </Suspense>
        </main>
      </div>
    </div>
  );
}

async function CustomerTopBar() {
  const customer = await requireCustomer();

  return <TopBar role="customer" name={customer.username} email={customer.email} />;
}

async function RentalSections() {
  const customer = await requireCustomer();
  const rentals = await readCustomerRentals(customer.username);

  const active = rentals
    .filter((r) => r.status === "active")
    .sort((a, b) => a.returnDate.localeCompare(b.returnDate)); // due back soonest first
  const upcoming = rentals
    .filter((r) => r.status === "upcoming")
    .sort((a, b) => a.pickupDate.localeCompare(b.pickupDate)); // next pickup first
  const past = rentals
    .filter((r) => r.status === "completed" || r.status === "cancelled")
    .sort((a, b) => b.pickupDate.localeCompare(a.pickupDate)); // most recent first

  if (rentals.length === 0) {
    return (
      <div className="bg-white/10 border-3 border-black rounded-xl shadow-xl p-10 text-center flex flex-col items-center gap-4">
        <h2 className="text-2xl font-bold">No rentals yet</h2>
        <p className="text-white/70 text-lg">When you book a car, it shows up here.</p>
        <Link href="/customer/dashboard" className={buttonStyles.primary}>
          FIND A CAR
        </Link>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-10">
      <Section title="Active" rentals={active} />
      <Section title="Upcoming" rentals={upcoming} />
      <Section title="Past" rentals={past} />
    </div>
  );
}

function Section({ title, rentals }: { title: string; rentals: CustomerRental[] }) {
  if (rentals.length === 0) return null;
  return (
    <section className="flex flex-col gap-4">
      <h2 className="text-2xl font-semibold">
        {title} <span className="text-white/50">({rentals.length})</span>
      </h2>
      <ul className="flex flex-col gap-4">
        {rentals.map((rental) => (
          <RentalCard key={rental.id} rental={rental} />
        ))}
      </ul>
    </section>
  );
}

function RentalCard({ rental }: { rental: CustomerRental }) {
  const badge = BADGE[rental.status];
  const faded = rental.status === "completed" || rental.status === "cancelled";
  const sameLocation = rental.pickupLocation === rental.dropoffLocation;

  return (
    <li
      className={`bg-white/10 border-3 rounded-xl shadow-xl overflow-hidden flex flex-col md:flex-row ${
        rental.urgent ? "border-red-500" : "border-black"
      } ${faded ? "opacity-80" : ""}`}
    >
      {rental.imageUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={rental.imageUrl}
          alt={rental.carTitle}
          className={`w-full md:w-60 aspect-[4/3] object-cover bg-black/40 shrink-0 ${rental.status === "cancelled" ? "grayscale" : ""}`}
        />
      ) : (
        <div className="w-full md:w-60 aspect-[4/3] shrink-0 flex items-center justify-center bg-black/40 text-white/50">
          No photo
        </div>
      )}

      <div className="flex-1 min-w-0 p-5 flex flex-col gap-3">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0">
            <h3 className="text-2xl font-bold">{rental.carTitle}</h3>
            <p className="text-white/70">{rental.carDetails}</p>
          </div>
          <span className={`px-3 py-1 text-sm font-semibold rounded-md ${badge.className}`}>{badge.label}</span>
        </div>

        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2 text-white/90">
          <div>
            <dt className="text-sm text-white/50">Dates</dt>
            <dd>
              {formatShortDate(rental.pickupDate)} → {formatShortDate(rental.returnDate)}{" "}
              <span className="text-white/60">
                ({rental.days} day{rental.days === 1 ? "" : "s"})
              </span>
            </dd>
          </div>
          <div>
            <dt className="text-sm text-white/50">{sameLocation ? "Pick-up and drop-off" : "Pick-up → drop-off"}</dt>
            <dd>{sameLocation ? rental.pickupLocation : `${rental.pickupLocation} → ${rental.dropoffLocation}`}</dd>
          </div>
          <div>
            <dt className="text-sm text-white/50">Total</dt>
            <dd>
              <span className="font-semibold">${rental.totalPrice.toFixed(2)}</span>{" "}
              <span className="text-white/60">(${rental.dailyRate.toFixed(2)}/day)</span>
            </dd>
          </div>
          <div>
            <dt className="text-sm text-white/50">Booking number</dt>
            <dd className="font-mono">{rental.reference}</dd>
          </div>
        </dl>

        <p className={`font-semibold ${rental.urgent ? "text-red-300" : "text-white/80"}`}>{rental.detail}</p>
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
