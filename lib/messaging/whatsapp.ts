export function normalizeWhatsAppNumber(phone: string): string | null {
  let digits = phone.replace(/\D/g, "");

  if (digits.startsWith("00")) {
    digits = digits.slice(2);
  }

  // North American (Canada / US) national format is 10 digits.
  // Google Places and local sources often return these without the country code.
  // Prepend 1 so wa.me receives a proper E.164-style number without +.
  if (digits.length === 10 && /^[2-9]\d{9}$/.test(digits)) {
    digits = `1${digits}`;
  } else if (digits.startsWith("1") && digits.length === 11) {
    // already international NANP
  } else if (digits.startsWith("01") && digits.length === 12) {
    // occasional leading zero on international
    digits = digits.slice(1);
  }

  // Accept any other well-formed international number (7–15 digits after country code).
  // Do not force Nigerian 234 — this app reaches foreign (primarily Canadian) businesses.
  if (!/^[1-9]\d{7,14}$/.test(digits)) {
    return null;
  }

  return digits;
}

export function buildWhatsAppUrl(
  phone: string,
  message?: string | null,
): string | null {
  const number = normalizeWhatsAppNumber(phone);
  if (!number) return null;

  const text = message?.trim();
  return `https://wa.me/${number}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
}
