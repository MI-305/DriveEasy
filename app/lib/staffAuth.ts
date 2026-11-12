import { redirect } from "next/navigation";
import { readSessionCookie } from "@/app/lib/session";

/** The signed-in staff member, or null. Use in server actions that return a message. */
export const getStaff = () => readSessionCookie("staff");

/** For pages and actions: returns the staff member, or sends the visitor to the staff login. */
export async function requireStaff() {
  const staff = await getStaff();
  if (!staff) redirect("/staff/login");
  return staff;
}