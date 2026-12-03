// GET /staff/maintenance/pdf: downloads the current maintenance alerts as a PDF report.
// Built fresh on every click, so it always matches what's flagged right now.
import autoTable from "jspdf-autotable";
import { readMaintenanceAlerts } from "@/app/lib/cars";
import { ALERT_TEXT, TABLE_STYLES, pdfResponse, pdfSafe, plural, startReport, writeEmptyNote } from "@/app/lib/pdf-report";
import { BUSINESS_TIME_ZONE, todayLocal } from "@/app/lib/rental-status";
import { getStaff } from "@/app/lib/staffAuth";

export async function GET() {
  // Staff only. (Reading the login cookie also stops Next.js from caching the file.)
  if (!(await getStaff())) {
    return new Response("Please log in as staff to download maintenance alerts.", { status: 401 });
  }

  const alerts = await readMaintenanceAlerts(); // immediate first, then waiting longest
  const today = todayLocal();
  const immediate = alerts.filter((alert) => alert.immediate).length;

  const { doc, startY } = startReport("Maintenance alerts", [
    `${plural(alerts.length, "car")} flagged  |  ${immediate} immediate  |  ${alerts.length - immediate} non-immediate`,
  ]);

  if (alerts.length === 0) {
    writeEmptyNote(doc, "No cars are currently flagged for maintenance.", startY);
  } else {
    autoTable(doc, {
      ...TABLE_STYLES,
      startY,
      head: [["Level", "Car", "Pickup location", "Reason", "Flagged"]],
      body: alerts.map((alert) => [
        alert.immediate ? "Immediate" : "Non-immediate",
        alert.carTitle,
        pdfSafe(alert.pickupLocation),
        alert.reason,
        flaggedText(alert.flaggedAt, today),
      ]),
      columnStyles: { 0: { cellWidth: 85 } },
      // Immediate alerts in bold red so they stand out on paper too.
      didParseCell: (data) => {
        if (data.section === "body" && data.column.index === 0 && data.cell.raw === "Immediate") {
          Object.assign(data.cell.styles, ALERT_TEXT);
        }
      },
    });
  }

  return pdfResponse(doc, `maintenance-alerts-${today}.pdf`);
}

/** "Nov 30, 2026 (today)", "Nov 27, 2026 (3 days ago)" in Toronto time. */
function flaggedText(flaggedAtIso: string, today: string): string {
  const flagged = new Date(flaggedAtIso);
  const day = flagged.toLocaleDateString("en-CA", { timeZone: BUSINESS_TIME_ZONE });
  const days = Math.round((Date.parse(today) - Date.parse(day)) / 86_400_000);
  const label = flagged.toLocaleDateString("en-US", {
    timeZone: BUSINESS_TIME_ZONE,
    month: "short",
    day: "numeric",
    year: "numeric",
  });
  const ago = days <= 0 ? "today" : days === 1 ? "yesterday" : `${days} days ago`;
  return `${label} (${ago})`;
}
