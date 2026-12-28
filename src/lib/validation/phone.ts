/** Indian mobile numbers (BR-01). Returns +91XXXXXXXXXX, or null when invalid. */
export function normalizePhone(input: string): string | null {
  let digits = input.trim().replace(/[\s\-.()]/g, "");
  if (digits.startsWith("+91")) digits = digits.slice(3);
  else if (digits.length === 12 && digits.startsWith("91")) digits = digits.slice(2);
  else if (digits.length === 11 && digits.startsWith("0")) digits = digits.slice(1);
  return /^[6-9]\d{9}$/.test(digits) ? `+91${digits}` : null;
}

export const INVALID_PHONE_MESSAGE = "Enter a 10-digit Indian mobile number starting with 6 to 9";
