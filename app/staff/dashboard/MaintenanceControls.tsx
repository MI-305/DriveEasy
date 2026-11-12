import { clearMaintenanceAction, flagMaintenanceAction } from "../maintenance/actions";
import { MAINTENANCE_LEVELS, MAINTENANCE_REASONS, type CarWithMaintenance } from "@/app/lib/maintenance";

const selectClass = "px-3 py-2 rounded-lg bg-black/40 border border-white/20 text-white text-base focus:outline-none focus:border-indigo-500";

// UI-4.1: shown on each car card. Flag the car, or mark it as fixed if it is already flagged.
export default function MaintenanceControls({ car }: { car: CarWithMaintenance }) {
  if (car.maintenance) {
    const immediate = car.maintenance.level === "Immediate";
    return (
      <form action={clearMaintenanceAction} className="mt-3 flex flex-wrap items-center gap-3">
        <input type="hidden" name="id" value={car.id} />
        <p className={`font-semibold ${immediate ? "text-red-300" : "text-amber-300"}`}>
          Needs maintenance ({car.maintenance.level}): {car.maintenance.reason}
        </p>
        <button type="submit" className="px-4 py-2 bg-emerald-600 text-white font-semibold rounded-lg hover:bg-emerald-500">
          MARK AS FIXED
        </button>
      </form>
    );
  }

  return (
    <form action={flagMaintenanceAction} className="mt-3 flex flex-wrap items-center gap-2">
      <input type="hidden" name="id" value={car.id} />
      <label className="sr-only" htmlFor={`reason-${car.id}`}>Maintenance reason</label>
      <select id={`reason-${car.id}`} name="reason" className={selectClass} defaultValue="Oil change">
        {MAINTENANCE_REASONS.map((r) => <option key={r} value={r}>{r}</option>)}
      </select>
      <label className="sr-only" htmlFor={`level-${car.id}`}>Urgency</label>
      <select id={`level-${car.id}`} name="level" className={selectClass} defaultValue="Non-immediate">
        {MAINTENANCE_LEVELS.map((l) => <option key={l} value={l}>{l}</option>)}
      </select>
      <button type="submit" className="px-4 py-2 bg-amber-600 text-white font-semibold rounded-lg hover:bg-amber-500">
        FLAG
      </button>
    </form>
  );
}