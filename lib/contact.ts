import { normalizePhone } from "@/lib/hr";

// Ангийн холбоо барих мэдээлэл ("Холбоо барих" хэсэг болон footer-т нэг дороос)

export const CONTACT = {
  address: "Сонсголон цэргийн хүрээ",
  phone: "7217-2146",
  phoneHref: "tel:+97672172146",
  email: "unit013@gmail.com",
};

// Холбоо барих формын талбар бүрийн дээд урт (формын maxLength, API, өгөгдлийн сан бүгд ашиглана)
export const CONTACT_LIMITS = { name: 100, email: 200, phone: 30, subject: 200, message: 5000 } as const;

/**
 * Иргэний үлдээсэн утас (заавал биш): хоосон бол хоосон, Монголын дугаар 8 оронгоор ("+976 9911-2233" → "99112233"),
 * гадаадынх "+82…" хэлбэрээр. Дугаар биш бол null.
 */
export function contactPhone(value: string): string | null {
  const phone = value.replace(/[\s\-()]/g, "");
  if (!phone) return "";
  return normalizePhone(phone) ?? (/^\+\d{9,15}$/.test(phone) ? phone : null);
}

// Ирсэн зурвасын мэдэгдлийн tag: утсан дээр үргэлж ганц мэдэгдэл байна, апп дээр зурвасуудаа нээхэд хаагдана
export const MESSAGES_TAG = "contact-messages";
