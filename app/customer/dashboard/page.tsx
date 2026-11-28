import Link from "next/link";
import { Suspense } from "react";
import { db } from "@/app/lib/db";
import { readAvailableCars, readAvailableCategories } from "@/app/lib/cars";
import { readFilters } from "@/app/lib/catalog";
import { requireCustomer } from "@/app/lib/customerAuth";
import { buttonStyles } from "@/components/layouts/styles";
import { CarResults } from "@/components/layouts/CarResults";
import { SearchBar } from "@/components/layouts/SearchBar";
import TopBar, { TopBarSkeleton } from "@/components/layouts/TopBar";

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

  const [cars, types, details] = await Promise.all([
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
  ]);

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
        <div className="mx-auto w-full max-w-5xl flex flex-col gap-6">
          <div className="flex flex-row items-center justify-between gap-4">
            <h1 className="text-4xl font-extrabold tracking-tight">Search Available Cars</h1>
            <Link href="/customer/rental-history" className={buttonStyles.back}>
              RENTAL HISTORY
            </Link>
          </div>

          <SearchBar filters={filters} types={types} today={today} />

          <h2 className="text-2xl font-semibold">Results ({cars.length})</h2>
          <CarResults cars={cars} bookQuery={bookQuery} />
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
