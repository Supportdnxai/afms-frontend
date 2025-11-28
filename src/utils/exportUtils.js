// src/utils/exportUtils.js
import * as XLSX from "xlsx";
import jsPDF from "jspdf";
import "jspdf-autotable";
import { saveAs } from "file-saver";
import logoDataUrl from "../assets/logo1.jpg"; // make sure this exists or change path

// Export JSON array to Excel (.xlsx)
export function exportToExcel(jsonData = [], fileName = "report.xlsx") {
  const worksheet = XLSX.utils.json_to_sheet(jsonData);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, "Report");
  const wbout = XLSX.write(workbook, { bookType: "xlsx", type: "array" });
  saveAs(new Blob([wbout], { type: "application/octet-stream" }), fileName);
}

// Export JSON to CSV
export function exportToCSV(jsonData = [], fileName = "report.csv") {
  const worksheet = XLSX.utils.json_to_sheet(jsonData);
  const csv = XLSX.utils.sheet_to_csv(worksheet);
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  saveAs(blob, fileName);
}

// Export to PDF using jsPDF and autoTable
export async function exportToPDF(jsonData = [], columns = [], title = "Report") {
  const doc = new jsPDF("p", "pt", "a4");
  // Add logo if available
  try {
    // logoDataUrl can be an imported image — jsPDF accepts DataURL. If import returns a path, you may want to convert it to dataURL.
    // We'll try to add it — if fails, skip.
    doc.addImage(logoDataUrl, "JPEG", 40, 20, 60, 60);
  } catch (e) {
    /* ignore if cannot embed */
  }

  doc.setFontSize(16);
  doc.text(title, 120, 50);

  const head = [columns];
  const body = jsonData.map((row) => columns.map((c) => row[c] ?? ""));

  doc.autoTable({
    head,
    body,
    startY: 90,
    theme: "grid",
    headStyles: { fillColor: [46, 125, 50], textColor: 255, fontSize: 9 },
    styles: { fontSize: 9, cellPadding: 4 },
    columnStyles: {},
  });

  doc.save(`${title}.pdf`);
}
