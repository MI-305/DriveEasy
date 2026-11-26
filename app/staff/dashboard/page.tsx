import { Suspense } from "react";
import Link from "next/link";
import { db } from "@/app/lib/db";
import { readCars } from "@/app/lib/cars";
import { requireStaff } from "@/app/lib/staffAuth";
import TopBar, { TopBarSkeleton } from "@/components/layouts/TopBar";
import CarForm from "../dashboard/CarForm";
import CarControls from "../dashboard/CarControls";
import MaintenanceControls from "../dashboard/MaintenanceControls";

// UI-6.1: Staff car catalog page (/staff/cars)
export default function StaffCarsPage() {
  return (
    <div className="min-h-screen w-full bg-gradient-to-br from-indigo-900 via-slate-800 to-blue-900">
      <Suspense fallback={<TopBarSkeleton />}>
        <StaffTopBar />
      </Suspense>

      <div className="w-full flex flex-col items-center py-10 px-4">
        <main className="w-full max-w-5xl flex flex-col gap-8">
          <div className="flex items-center justify-between">
            <h1 className="text-5xl font-extrabold tracking-tight text-white">Car Catalog</h1>
            <div className="flex gap-3">
              <Link href="/staff/maintenance" className="px-6 py-3 bg-amber-600 text-white font-semibold rounded-lg hover:bg-amber-500">
                MAINTENANCE ALERTS
              </Link>
              <Link href="/staff/rental-activity" className="px-6 py-3 bg-blue-600 text-white font-semibold rounded-lg hover:bg-blue-500">
                RENTAL ACTIVITY
              </Link>
            </div>
          </div>

          <CarForm />

          <Suspense fallback={<p className="text-white/70 text-lg">Loading cars…</p>}>
            <CarList />
          </Suspense>
        </main>
      </div>
    </div>
  );
}

async function StaffTopBar() {
  const staff = await requireStaff();

  // The session cookie has no phone number, so read it from the database.
  const details = await db.staff.findUnique({
    where: { id: staff.id },
    select: { phoneNumber: true },
  });

  return (
    <TopBar
      role="staff"
      name={staff.username}
      email={staff.email}
      phone={details?.phoneNumber}
    />
  );
}

async function CarList() {
  await requireStaff(); // staff only; reading the cookie also makes this load fresh on every visit
  const cars = await readCars();

  return (
    <section className="flex flex-col gap-4">
      <h2 className="text-3xl font-extrabold text-white">Cars in catalog ({cars.length})</h2>
      {cars.length === 0 ? (
        <p className="text-white/70 text-lg">No cars yet. Add one above.</p>
      ) : (
        <ul className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {cars.map((car) => (
            <li key={car.id} className="bg-white/10 border-3 border-black rounded-xl shadow-xl overflow-hidden text-white">
              {car.imageUrl && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={car.imageUrl} alt={`${car.year} ${car.make} ${car.model}`} className="w-full aspect-[4/3] object-cover bg-black/40" />
              )}
              <div className="p-5 flex flex-col gap-1">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-2xl font-bold">{car.year} {car.make} {car.model}</h3>
                  <span className={`px-2 py-1 text-sm rounded-md ${car.status === "Maintenance" ? "bg-amber-700" : "bg-emerald-700"}`}>
                    {car.status}
                  </span>
                </div>
                <p className="text-white/80">
                  {car.category} · {car.transmission} · {car.seats} seats
                </p>
                <p className="text-white/80">Pickup location: {car.pickupLocation}</p>
                <p className="text-xl font-semibold">${car.dailyRate.toFixed(2)} / day</p>
                {car.description && <p className="text-white/70">{car.description}</p>}
                <MaintenanceControls car={car} />
                <CarControls car={car} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
