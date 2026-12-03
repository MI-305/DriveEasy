// Shared look for the downloadable PDF reports (maintenance alerts, rental activity, rental history).
// Needs: npm install jspdf jspdf-autotable
import { jsPDF } from "jspdf";
import type { UserOptions } from "jspdf-autotable";
import { BUSINESS_TIME_ZONE } from "@/app/lib/rental-status";

export const PDF_LEFT = 40;

/** The name printed at the top of every report. */
const BRAND = "DRIVEASY";

/** Table styling every report shares. Spread it into autoTable's options. */
export const TABLE_STYLES: Partial<UserOptions> = {
  styles: { font: "helvetica", fontSize: 9, cellPadding: 5, valign: "middle" },
  headStyles: { fillColor: [30, 41, 59], textColor: 255 },
  alternateRowStyles: { fillColor: [245, 246, 250] },
};

/** Red and bold, for "Immediate" and "Late" cells. */
export const ALERT_TEXT = { textColor: [185, 28, 28] as [number, number, number], fontStyle: "bold" as const };

/**
 * New letter-size PDF with the title, the time it was made and any summary lines.
 * Returns the document and where the table should start.
 */
export function startReport(
  title: string,
  summaryLines: string[],
  orientation: "portrait" | "landscape" = "portrait"
) {
  const doc = new jsPDF({ unit: "pt", format: "letter", orientation });
  const generated = new Date().toLocaleString("en-CA", {
    timeZone: BUSINESS_TIME_ZONE,
    dateStyle: "medium",
    timeStyle: "short",
  });

  doc.setFont("helvetica", "bold");
  doc.setFontSize(18);
  doc.text(`${BRAND} - ${title}`, PDF_LEFT, 50);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.setTextColor(90);
  let y = 68;
  for (const line of [`Generated ${generated} (Toronto time)`, ...summaryLines]) {
    doc.text(line, PDF_LEFT, y);
    y += 14;
  }
  doc.setTextColor(0);

  return { doc, startY: y + 4 };
}

/** The line shown instead of a table when there is nothing to list. */
export function writeEmptyNote(doc: jsPDF, text: string, y: number) {
  doc.setFontSize(12);
  doc.text(text, PDF_LEFT, y + 12);
}

/** Adds page numbers and sends the PDF as a download. */
export function pdfResponse(doc: jsPDF, fileName: string): Response {
  const pages = doc.getNumberOfPages();
  const width = doc.internal.pageSize.getWidth();
  const height = doc.internal.pageSize.getHeight();
  for (let page = 1; page <= pages; page++) {
    doc.setPage(page);
    doc.setFontSize(9);
    doc.setTextColor(120);
    doc.text(`Page ${page} of ${pages}`, width - PDF_LEFT, height - 24, { align: "right" });
  }

  return new Response(doc.output("arraybuffer"), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${fileName}"`,
      "Cache-Control": "no-store",
    },
  });
}

/** "2026-11-18" -> "Nov 18, 2026" */
export function longDate(date: string): string {
  return new Date(`${date}T12:00:00Z`).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}

/** 123.5 -> "$123.50" */
export const money = (amount: number) => `$${amount.toFixed(2)}`;

/**
 * The PDF's built-in font can't draw some symbols (like the arrow in "Downtown → Airport"),
 * so swap them for plain text.
 */
export const pdfSafe = (text: string) => text.replace(/\s*→\s*/g, " to ");

export const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;
