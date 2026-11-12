"use server";

import { refresh } from "next/cache";
import { clearCar, flagCar } from "@/app/lib/maintenance";
import { requireStaff } from "@/app/lib/staffAuth";

// UI-4.1: runs on the server when staff flag a car or mark it as fixed.
export async function flagMaintenanceAction(formData: FormData) {
  await requireStaff();
  await flagCar(String(formData.get("id")), String(formData.get("reason")), String(formData.get("level")));
  refresh();
}

export async function clearMaintenanceAction(formData: FormData) {
  await requireStaff();
  await clearCar(String(formData.get("id")));
  refresh();
}
