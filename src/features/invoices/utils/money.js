const symbols = { UAH: "₴", USD: "$", EUR: "€" };

export function decimalToMinor(value) {
  const normalized = String(value ?? "").trim().replace(",", ".");
  if (!/^\d+(?:\.\d{1,2})?$/.test(normalized)) return null;
  const [whole, fraction = ""] = normalized.split(".");
  return BigInt(whole) * 100n + BigInt(fraction.padEnd(2, "0"));
}

export function minorToDecimal(value) {
  if (value == null) return "";
  const negative = value < 0n; const absolute = negative ? -value : value;
  return `${negative ? "-" : ""}${absolute / 100n}.${String(absolute % 100n).padStart(2, "0")}`;
}

export function subtractMoney(amount, paid) { const total = decimalToMinor(amount); const payment = decimalToMinor(paid); return total == null || payment == null ? null : minorToDecimal(total - payment); }

export function formatMoney(value, currency = "UAH") {
  if (value == null || value === "") return "—";
  const normalized = String(value).replace(",", "."); const [wholeRaw, fractionRaw = ""] = normalized.split(".");
  if (!/^\d+$/.test(wholeRaw) || !/^\d*$/.test(fractionRaw)) return `${value} ${currency}`;
  const whole = wholeRaw.replace(/\B(?=(\d{3})+(?!\d))/g, "\u00a0"); const fraction = fractionRaw.padEnd(2, "0").slice(0, 2);
  return `${whole},${fraction}\u00a0${symbols[currency] || currency}`;
}

export function safePdfFilename(header, invoiceNumber) {
  const encoded = header?.match(/filename\*=UTF-8''([^;]+)/i)?.[1]; const plain = header?.match(/filename="?([^";]+)"?/i)?.[1];
  let candidate = encoded ? decodeURIComponent(encoded) : plain;
  candidate = (candidate || `Invoice_${invoiceNumber || "invoice"}.pdf`).replace(/[\\/:*?"<>|\r\n]/g, "_").trim();
  return candidate.toLowerCase().endsWith(".pdf") ? candidate : `${candidate}.pdf`;
}

export function downloadPdfResponse(response, invoiceNumber) {
  const type = response?.headers?.["content-type"] || response?.data?.type || "";
  if (!(response?.data instanceof Blob) || (!type.includes("pdf") && !type.includes("octet-stream"))) throw new Error("invalid-pdf");
  const url = URL.createObjectURL(response.data); const link = document.createElement("a");
  link.href = url; link.download = safePdfFilename(response.headers?.["content-disposition"], invoiceNumber); document.body.appendChild(link);
  try { link.click(); } finally { link.remove(); URL.revokeObjectURL(url); }
}

export function downloadActPdfResponse(response, invoiceNumber) {
  const type = response?.headers?.["content-type"] || response?.data?.type || "";
  if (!(response?.data instanceof Blob) || (!type.includes("pdf") && !type.includes("octet-stream"))) throw new Error("invalid-pdf");
  const url = URL.createObjectURL(response.data); const link = document.createElement("a");
  link.href = url; link.download = `Act_${String(invoiceNumber || "invoice").replace(/[\\/:*?"<>|\r\n]/g, "_")}.pdf`; document.body.appendChild(link);
  try { link.click(); } finally { link.remove(); URL.revokeObjectURL(url); }
}
