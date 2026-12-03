// GET /staff/rental-activity/pdf: downloads the Rental Activity list as a PDF.
// Takes the same ?status= and ?q= as the page, so the PDF matches what staff are looking at.
import autoTable from "jspdf-autotable";
import type { NextRequest } from "next/server";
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
import { readRentalHistory, type RentalRow } from "@/app/lib/rentals";
import { getStaff } from "@/app/lib/staffAuth";

const STATUS_LABEL: Record<RentalRow["status"], string> = {
  late: "Late",
  rented: "Rented",
  returned: "Returned",
};

export async function GET(request: NextRequest) {
  if (!(await getStaff())) {
    return new Response("Please log in as staff to download rental activity.", { status: 401 });
  }

  // Same filters as the page.
  const params = request.nextUrl.searchParams;
  const requested = params.get("status") ?? "";
  const filter = Object.keys(STATUS_LABEL).includes(requested) ? (requested as RentalRow["status"]) : null;
  const query = (params.get("q") ?? "").trim();
  const needle = query.toLowerCase();

  const rentals = await readRentalHistory(); // late first, then rented, then returned
  const shown = rentals.filter(
    (r) =>
      (!filter || r.status === filter) &&
      (!needle || r.customer.toLowerCase().includes(needle) || r.carTitle.toLowerCase().includes(needle))
  );
  const count = (status: RentalRow["status"]) => shown.filter((r) => r.status === status).length;

  const summary = [
    `${plural(shown.length, "rental")}  |  ${count("late")} late  |  ${count("rented")} rented  |  ${count("returned")} returned`,
  ];
  const applied = [filter ? `status "${STATUS_LABEL[filter]}"` : "", query ? `search "${query}"` : ""].filter(Boolean);
  if (applied.length > 0) summary.push(`Filtered by ${applied.join(" and ")}`);

  const { doc, startY } = startReport("Rental activity", summary, "landscape");

  if (shown.length === 0) {
    writeEmptyNote(doc, rentals.length === 0 ? "No rentals yet." : "No rentals match these filters.", startY);
  } else {
    autoTable(doc, {
      ...TABLE_STYLES,
      startY,
      head: [["Status", "Car", "Customer", "Pick-up / drop-off", "Picked up", "Due back", "Details", "Total"]],
      body: shown.map((r) => [
        STATUS_LABEL[r.status],
        r.carTitle,
        r.customer,
        pdfSafe(r.route),
        longDate(r.pickupDate),
        longDate(r.dueDate),
        r.detail,
        money(r.totalPrice),
      ]),
      columnStyles: { 0: { cellWidth: 60 }, 7: { halign: "right" } },
      // Late rentals in bold red.
      didParseCell: (data) => {
        if (data.section === "body" && data.column.index === 0 && data.cell.raw === "Late") {
          Object.assign(data.cell.styles, ALERT_TEXT);
        }
      },
    });
  }

  return pdfResponse(doc, `rental-activity-${todayLocal()}.pdf`);
}
