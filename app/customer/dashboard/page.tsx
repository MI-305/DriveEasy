import { Suspense } from "react";
import { db } from "@/app/lib/db";
import { readAvailableCars, readAvailableCategories } from "@/app/lib/cars";
import { SEARCH_PATH, readFilters } from "@/app/lib/catalog";
import { requireCustomer } from "@/app/lib/customerAuth";
import { CarResults } from "@/components/layouts/CarResults";
import { FilterSidebar } from "@/components/layouts/FilterSidebar";
import { shortLocationName } from "@/app/lib/locations";
import TopBar, { TopBarSkeleton } from "@/components/layouts/TopBar";
import { RentalHistoryLink } from "@/components/layouts/RentalHistoryLink";
import { countLateReturns } from "@/app/lib/rentals";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

const pageBg = "min-h-screen w-full bg-gradient-to-br from-indigo-900 via-slate-800 to-blue-900 text-white";

async function DashboardContent({ searchParams }: { searchParams: SearchParams }) {
  const customer = await requireCustomer();

  // YYYY-MM-DD in the business's time zone (the server itself may run in UTC).
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "America/Toronto" });

  // Drop a pick-up date from the URL that's malformed or in the past.
  const raw = readFilters(await searchParams);
  const pickupOk = !!raw.pickup && /^\d{4}-\d{2}-\d{2}$/.test(raw.pickup) && raw.pickup >= today;
  const filters = { ...raw, pickup: pickupOk ? raw.pickup : "" };

  const [cars, types, details, lateCount, allLocations] = await Promise.all([
    readAvailableCars({
      category: filters.type || undefined,
      pickupLocation: filters.pickupLocation || undefined,
      pickupDate: filters.pickup || undefined, // hide cars already taken on that day
    }),
    readAvailableCategories(),
    // The session cookie has no phone number, so read it from the database.
    db.customer.findUnique({
      where: { username: customer.username },
      select: { phoneNumber: true },
    }),
    countLateReturns(customer.username), // for the Rental History button
    // Same search without the location, to count cars per branch for the sidebar.
    readAvailableCars({
      category: filters.type || undefined,
      pickupDate: filters.pickup || undefined,
    }),
  ]);

  const locationCounts: Record<string, number> = {};
  for (const car of allLocations) locationCounts[car.pickupLocation] = (locationCounts[car.pickupLocation] ?? 0) + 1;

  // What the results heading says, e.g. "2 cars at Calgary · Airport (YYC)" / "SUV · Dec 5 · cheapest first".
  const resultsTitle =
    `${cars.length} car${cars.length === 1 ? "" : "s"}` +
    (filters.pickupLocation ? ` at ${shortLocationName(filters.pickupLocation)}` : " available");
  const resultsDetail = [
    filters.type || "All types",
    filters.pickup
      ? new Date(`${filters.pickup}T12:00:00Z`).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" })
      : "Today",
    "cheapest first",
  ].join(" · ");

  // Carried to the car's page so a booking can start from the same choices.
  const bookQuery = new URLSearchParams(
    Object.entries({
      pickup: filters.pickup,
      pickupLocation: filters.pickupLocation,
      dropoffLocation: filters.dropoffLocation,
    }).filter(([, value]) => value)
  ).toString();

  return (
    <div className={pageBg}>
      <TopBar
        role="customer"
        name={customer.username}
        email={customer.email}
        phone={details?.phoneNumber}
      />

      <div className="px-6 py-10">
        <div className="mx-auto w-full max-w-6xl flex flex-col gap-6">
          <div className="flex flex-row flex-wrap items-center justify-between gap-4">
            <h1 className="text-4xl font-extrabold tracking-tight">Search Available Cars</h1>
            <RentalHistoryLink late={lateCount} />
          </div>

          {/* Filters on the left, results on the right (stacked on phones). */}
          <div className="grid grid-cols-1 md:grid-cols-[18rem_minmax(0,1fr)] gap-6 items-start">
            <FilterSidebar
              searchPath={SEARCH_PATH}
              filters={{
                pickup: filters.pickup ?? "",
                pickupLocation: filters.pickupLocation ?? "",
                type: filters.type ?? "",
              }}
              types={types}
              today={today}
              counts={locationCounts}
            />

            <section aria-labelledby="results-title" className="flex flex-col gap-4 min-w-0">
              <div>
                <h2 id="results-title" className="text-2xl font-semibold">{resultsTitle}</h2>
                <p className="text-white/60">{resultsDetail}</p>
              </div>
              <CarResults cars={cars} bookQuery={bookQuery} />
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function CustomerDashboardPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <Suspense
      fallback={
        <div className={pageBg}>
          <TopBarSkeleton />
        </div>
      }
    >
      <DashboardContent searchParams={searchParams} />
    </Suspense>
  );
}
