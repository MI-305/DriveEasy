// GET /customer/rental-history/pdf: downloads the signed-in customer's own rentals as a PDF.
// Only ever their own bookings: the username comes from the login cookie, never the URL.
import autoTable from "jspdf-autotable";
import { requireCustomer } from "@/app/lib/customerAuth";
import {
  ALERT_TEXT,
  TABLE_STYLES,
  longDate,
  money,
  pdfResponse,
  pdfSafe,
  plural,
  startReport,
  writeEmptyNote,
} from "@/app/lib/pdf-report";
import { todayLocal } from "@/app/lib/rental-status";
import { readCustomerRentals, type CustomerRental } from "@/app/lib/rentals";

const STATUS_LABEL: Record<CustomerRental["status"], string> = {
  active: "Active",
  upcoming: "Upcoming",
  completed: "Completed",
  cancelled: "Cancelled",
};

export async function GET() {
  const customer = await requireCustomer(); // not signed in: sent to the login page
  const rentals = await readCustomerRentals(customer.username);

  // Same order as the page: active (due back soonest), upcoming (next pick-up), then past (newest first).
  const active = rentals.filter((r) => r.status === "active").sort((a, b) => a.returnDate.localeCompare(b.returnDate));
  const upcoming = rentals.filter((r) => r.status === "upcoming").sort((a, b) => a.pickupDate.localeCompare(b.pickupDate));
  const past = rentals
    .filter((r) => r.status === "completed" || r.status === "cancelled")
    .sort((a, b) => b.pickupDate.localeCompare(a.pickupDate));
  const ordered = [...active, ...upcoming, ...past];

  const count = (status: CustomerRental["status"]) => rentals.filter((r) => r.status === status).length;
  const late = active.filter((r) => r.urgent).length;
  const completedTotal = rentals.filter((r) => r.status === "completed").reduce((sum, r) => sum + r.totalPrice, 0);

  const { doc, startY } = startReport("Rental history", [
    `Customer: ${customer.username}`,
    `${plural(rentals.length, "booking")}  |  ${count("active")} active${late > 0 ? ` (${late} late)` : ""}  |  ${count("upcoming")} upcoming  |  ${count("completed")} completed  |  ${count("cancelled")} cancelled`,
    `Total for completed rentals: ${money(completedTotal)}`,
  ], "landscape");

  if (ordered.length === 0) {
    writeEmptyNote(doc, "No rentals yet.", startY);
  } else {
    autoTable(doc, {
      ...TABLE_STYLES,
      startY,
      head: [["Booking", "Car", "Status", "Pick-up", "Return", "Locations", "Days", "Total", "Details"]],
      body: ordered.map((r) => [
        r.reference,
        r.carTitle,
        r.urgent ? "Late" : STATUS_LABEL[r.status],
        longDate(r.pickupDate),
        longDate(r.returnDate),
        r.pickupLocation === r.dropoffLocation
          ? pdfSafe(r.pickupLocation)
          : pdfSafe(`${r.pickupLocation} to ${r.dropoffLocation}`),
        String(r.days),
        money(r.totalPrice),
        r.detail,
      ]),
      columnStyles: { 6: { halign: "right" }, 7: { halign: "right" } },
      // A late return in bold red.
      didParseCell: (data) => {
        if (data.section === "body" && data.column.index === 2 && data.cell.raw === "Late") {
          Object.assign(data.cell.styles, ALERT_TEXT);
        }
      },
    });
  }

  return pdfResponse(doc, `rental-history-${todayLocal()}.pdf`);
}
