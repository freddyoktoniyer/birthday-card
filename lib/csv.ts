function cell(value: string | number | null) {
  let s = value === null ? "" : String(value);
  // Cegah Excel mengeksekusi isi sel sebagai rumus.
  if (typeof value === "string" && /^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\r\n]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s;
}

/** CSV dengan BOM agar Excel membaca UTF-8 dengan benar. */
export function toCsv(rows: (string | number | null)[][]) {
  return "\uFEFF" + rows.map((r) => r.map(cell).join(",")).join("\r\n") + "\r\n";
}
