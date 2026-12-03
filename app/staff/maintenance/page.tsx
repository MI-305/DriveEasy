import { Suspense } from "react";
import Link from "next/link";
import { maintenanceAlerts } from "@/app/lib/maintenance";
import { requireStaff } from "@/app/lib/staffAuth";
import { buttonStyles } from "@/components/layouts/styles";
import MaintenanceControls from "../dashboard/MaintenanceControls";

// UI-4.2: Staff maintenance alerts page (/staff/maintenance)
export default function MaintenancePage() {
  return (
    <div className="min-h-screen w-full flex flex-col items-center py-10 px-4 bg-gradient-to-br from-indigo-900 via-slate-800 to-blue-900">
      <main className="w-full max-w-5xl flex flex-col gap-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h1 className="text-5xl font-extrabold tracking-tight text-white">Maintenance Alerts</h1>
          <div className="flex items-center gap-3">
            <a
              href="/staff/maintenance/pdf"
              className="inline-flex items-center gap-2 px-6 py-3 bg-white/5 text-white font-semibold rounded-lg hover:bg-emerald-400"
            >
              <DownloadIcon />
              DOWNLOAD PDF
            </a>
            <Link
              href="/staff/dashboard"
              className="px-6 py-3 bg-white/5 text-white font-semibold rounded-lg hover:bg-emerald-400"
            >
              BACK
            </Link>
          </div>
        </div>

        <Suspense fallback={<p className="text-white/70 text-lg">Loading alerts…</p>}>
          <AlertList />
        </Suspense>
      </main>
    </div>
  );
}

async function AlertList() {
  await requireStaff(); // staff only; reading the cookie also makes this load fresh on every visit
  const alerts = await maintenanceAlerts();
  const immediateCount = alerts.filter((car) => car.maintenance!.level === "Immediate").length;

  if (alerts.length === 0) {
    return <p className="text-white/70 text-lg">No cars need maintenance right now.</p>;
  }

  return (
    <section className="flex flex-col gap-4">
      <p className="text-xl text-white">
        {alerts.length} car{alerts.length === 1 ? "" : "s"} need{alerts.length === 1 ? "s" : ""} maintenance
        {immediateCount > 0 && <span className="text-red-300 font-semibold"> ({immediateCount} immediate)</span>}
      </p>
      <ul className="flex flex-col gap-4">
        {alerts.map((car) => {
          const immediate = car.maintenance!.level === "Immediate";
          return (
            <li
              key={car.id}
              className={`rounded-xl shadow-xl p-5 text-white border-3 ${immediate ? "bg-red-900/40 border-red-500" : "bg-amber-900/30 border-amber-500"}`}
            >
              <div className="flex items-start justify-between gap-2">
                <h2 className="text-2xl font-bold">{car.year} {car.make} {car.model}</h2>
                <span className={`px-2 py-1 text-sm rounded-md ${immediate ? "bg-red-700" : "bg-amber-700"}`}>
                  {car.maintenance!.level}
                </span>
              </div>
              <p className="text-white/80">Pickup location: {car.pickupLocation}</p>
              <p className="text-white/80">Flagged on {new Date(car.maintenance!.flaggedAt).toLocaleString("en-CA")}</p>
              <MaintenanceControls car={car} />
            </li>
          );
        })}
      </ul>
    </section>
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
