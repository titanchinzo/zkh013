import "server-only";
import { connectToDatabase } from "@/lib/mongodb";
import Consent from "@/lib/models/Consent";
import { PRIVACY_VERSION } from "@/lib/privacy";

/** Энэ хүн нууцлалын бодлогын ОДООГИЙН хувилбарыг зөвшөөрсөн эсэх */
export async function hasConsent(userId: string): Promise<boolean> {
  await connectToDatabase();
  return Boolean(await Consent.exists({ userId, version: PRIVACY_VERSION }));
}

/**
 * Зөвшөөрлийг бүртгэнэ — consentError (lib/privacy.ts)-оор шалгасны дараа дуудна. Нэг хүний ижил хувилбарынхыг өдөрт нэг
 * л удаа: хүсэлтээ олон дахин илгээж (зориуд ч) санг дүүргэхгүй.
 */
export async function recordConsent(userId: string, place: "register" | "home") {
  await connectToDatabase();
  const today = { userId, version: PRIVACY_VERSION, createdAt: { $gt: new Date(Date.now() - 86_400_000) } };
  if (await Consent.exists(today)) return;
  await Consent.create({ userId, version: PRIVACY_VERSION, place });
}

/** Одоогийн бодлогыг зөвшөөрсөн хүмүүс, анх зөвшөөрсөн цагтай нь */
export async function consentDates(userIds: string[]): Promise<Map<string, Date>> {
  if (!userIds.length) return new Map();
  await connectToDatabase();
  const rows = await Consent.aggregate<{ _id: string; at: Date }>([
    { $match: { userId: { $in: userIds }, version: PRIVACY_VERSION } },
    { $group: { _id: "$userId", at: { $min: "$createdAt" } } },
  ]);
  return new Map(rows.map((r) => [r._id, r.at]));
}
