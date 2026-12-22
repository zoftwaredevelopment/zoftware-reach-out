export function normalizeWhatsAppNumber(phone: string): string | null {
  let digits = phone.replace(/\D/g, "");

  if (digits.startsWith("00")) {
    digits = digits.slice(2);
  }

  // Nigerian national: 0 + 10 digits (e.g. 0803...) → 234...
  if (digits.startsWith("0") && digits.length === 11) {
    digits = `234${digits.slice(1)}`;
  } else if (digits.length === 10 && /^[789]\d{9}$/.test(digits)) {
    digits = `234${digits}`;
  } else if (digits.startsWith("234") && digits.length >= 12) {
    // already international NG
  } else if (digits.length === 10 && /^[2-9]\d{9}$/.test(digits)) {
    // North American 10-digit
    digits = `1${digits}`;
  } else if (digits.startsWith("1") && digits.length === 11) {
    // already NANP
  } else if (digits.startsWith("01") && digits.length === 12) {
    digits = digits.slice(1);
  }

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

/** Opens the WhatsApp Web composer directly instead of handing off through wa.me. */
export function buildWhatsAppWebUrl(
  phone: string,
  message?: string | null,
): string | null {
  const number = normalizeWhatsAppNumber(phone);
  if (!number) return null;

  const params = new URLSearchParams({ phone: number });
  const text = message?.trim();
  if (text) params.set("text", text);

  return `https://web.whatsapp.com/send?${params.toString()}`;
}
