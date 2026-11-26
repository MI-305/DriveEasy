import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { readAvailableCar } from "@/app/lib/cars";
import { SEARCH_PATH, carTitle, formatRate, readFilters } from "@/app/lib/catalog";
import { requireCustomer } from "@/app/lib/customerAuth";
import { todayInToronto } from "@/app/lib/booking-rules";
import { buttonStyles } from "@/components/layouts/styles";
import BookingForm from "./BookingForm";

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default function CarPage({ params, searchParams }: Props) {
  return (
    <div className="min-h-screen w-full bg-gradient-to-br from-indigo-900 via-slate-800 to-blue-900 text-white px-6 py-10">
      <Suspense fallback={<p className="text-center text-white/70 text-lg">Loading car…</p>}>
        <CarContent params={params} searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function CarContent({ params, searchParams }: Props) {
  await requireCustomer();

  const { id } = await params;
  const car = await readAvailableCar(id);
  if (!car) notFound();

  const trip = readFilters(await searchParams);

  return (
    <div className="mx-auto w-full max-w-3xl flex flex-col gap-6 bg-white/10 border-3 border-black rounded-xl shadow-xl p-6">
      {car.imageUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={car.imageUrl} alt={carTitle(car)} className="w-full h-64 object-cover rounded-lg bg-black/40" />
      ) : (
        <div className="w-full h-64 flex items-center justify-center rounded-lg bg-black/40 text-white/50">
          No photo
        </div>
      )}

      <div>
        <h1 className="text-4xl font-extrabold tracking-tight">{carTitle(car)}</h1>
        <p className="text-2xl font-semibold text-emerald-300 mt-2">{formatRate(car.dailyRate)}</p>
        <p className="text-white/70 mt-1">
          {car.category} · {car.transmission} · {car.seats} seats
        </p>
      </div>

      {car.description && <p className="text-lg leading-relaxed">{car.description}</p>}

      <p className="text-white/70">Pick-up location: {car.pickupLocation}</p>
      {/* UA-2.2: the booking form (starts with the dates and drop-off chosen in the search). */}
      <BookingForm
        carId={car.id}
        dailyRate={car.dailyRate}
        pickupLocation={car.pickupLocation}
        today={todayInToronto()}
        initial={{ pickupDate: trip.pickup, dropoffLocation: trip.dropoffLocation }}
      />

      <div className="flex justify-center">
        <Link href={SEARCH_PATH} className={buttonStyles.back}>
          BACK TO RESULTS
        </Link>
      </div>
    </div>
  );
}