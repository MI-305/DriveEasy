import { redirect } from "next/navigation";
import { readSessionCookie } from "@/app/lib/session";

/** For server pages: returns the signed-in customer, or sends the visitor to the login page. */
export async function requireCustomer() {
  const customer = await readSessionCookie("customer");
  if (!customer) redirect("/customer/login");
  return customer;
}