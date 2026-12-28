import { normalizePhone } from "@/lib/validation/phone";

/** +91 60000 01117. Anything that is not a valid Indian mobile is shown as stored. */
export function formatPhone(phone: string) {
  const normalized = normalizePhone(phone);
  return normalized ? `+91 ${normalized.slice(3, 8)} ${normalized.slice(8)}` : phone;
}
