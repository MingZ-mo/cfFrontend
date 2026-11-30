import { sanitizeCsvCell } from "./sanitize";

function triggerCsvDownload(filename, csvContent) {
  const blob = new Blob([`\uFEFF${csvContent}`], {
    type: "text/csv;charset=utf-8;",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.setAttribute("download", filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// Simple CSV export utility
export function exportToCsv(filename, rows) {
  if (!rows || !rows.length) {
    triggerCsvDownload(filename, "");
    return;
  }

  const keys = Object.keys(rows[0]);
  const lines = [keys.map(sanitizeCsvCell).join(",")];
  for (const row of rows) {
    const vals = keys.map((k) => sanitizeCsvCell(row[k]));
    lines.push(vals.join(","));
  }

  triggerCsvDownload(filename, lines.join("\n"));
}
