// Сайт руу оруулах файлууд (мэдээний зураг, бичлэг, сургалтын материал, баярын дуу) — server болон client аль алинд ажиллана

import { NEWS_IMAGE_MAX_MB, NEWS_IMAGE_TYPES } from "@/lib/images";
import type { Role } from "@/lib/roles";
import { SONG_MAX_MB, SONG_TYPES } from "@/lib/songs";
import { TRAINING_FILE_TYPES, TRAINING_MAX_MB } from "@/lib/training";

// Мэдээний бичлэг (MIME -> өргөтгөл). Хөтөч бүр тоглуулж чаддаг формат.
export const NEWS_VIDEO_TYPES: Record<string, string> = {
  "video/mp4": "mp4",
  "video/webm": "webm",
  "video/quicktime": "mov",
};
// Бичлэгийн дээд хэмжээ (мэдээ, сургалт) — 6GB. Хэсэгчлэн (4MB) орох тул сүлжээ тасарвал үргэлжилнэ.
export const NEWS_VIDEO_MAX_MB = 6 * 1024;
// Нэг мэдээнд оруулах бичлэгийн дээд тоо
export const NEWS_MAX_VIDEOS = 5;
export const NEWS_VIDEO_ACCEPT = [...Object.keys(NEWS_VIDEO_TYPES), ".mp4", ".webm", ".mov"].join(",");

export type UploadKind = "news-image" | "news-video" | "training" | "training-video" | "chat-file" | "ahmad-image" | "song";

type UploadRule = {
  folder: string; // хадгалах хавтас (Vercel Blob-ийн замын эхний хэсэг ч мөн)
  types: Record<string, string>; // MIME -> өргөтгөл
  maxMb: number;
  roles: NonNullable<Role>[];
  // «Дурсамж» эрхтэй хүн (эрх нь role биш) ч оруулна
  ahmad?: boolean;
};

// Мэдээ оруулдаг бүх эрх (нийтлэгч ч мэдээндээ зураг, бичлэг оруулна)
const NEWS_ROLES: UploadRule["roles"] = ["admin", "moderator", "publisher"];

export const UPLOAD_KINDS: Record<UploadKind, UploadRule> = {
  "news-image": { folder: "news", types: NEWS_IMAGE_TYPES, maxMb: NEWS_IMAGE_MAX_MB, roles: NEWS_ROLES },
  "news-video": { folder: "videos", types: NEWS_VIDEO_TYPES, maxMb: NEWS_VIDEO_MAX_MB, roles: NEWS_ROLES },
  training: {
    folder: "training",
    types: Object.fromEntries(Object.entries(TRAINING_FILE_TYPES).map(([ext, { mime }]) => [mime, ext])),
    maxMb: TRAINING_MAX_MB,
    roles: ["admin", "publisher"],
  },
  // Сургалтын бичлэг — мэдээний бичлэгтэй ижил формат, хэмжээ. Сургалтын файл, бичлэгийг админ, нийтлэгч оруулна.
  "training-video": { folder: "training-videos", types: NEWS_VIDEO_TYPES, maxMb: NEWS_VIDEO_MAX_MB, roles: ["admin", "publisher"] },
  // Чатын файл — ямар ч төрөл, нийтэд нээгдэхгүй хувийн хавтсанд. Оруулалтыг зөвхөн чатын API эхлүүлнэ (roles хоосон).
  "chat-file": { folder: "chat-files", types: {}, maxMb: 2048, roles: [] },
  // «Дурсамж» хэсгийн түүхэн зураг — «Дурсамж» эрхтэй хүн эсвэл админ
  "ahmad-image": { folder: "ahmad", types: NEWS_IMAGE_TYPES, maxMb: NEWS_IMAGE_MAX_MB, roles: ["admin"], ahmad: true },
  // Баярын үед апп, сайтын ард тоглох дуу («Баяр, дуу» хуудас) — /songs/<файл> хаягаар нээгдэнэ (app/songs)
  song: { folder: "songs", types: SONG_TYPES, maxMb: SONG_MAX_MB, roles: ["admin"] },
};

/** Vercel Blob-ийн замын эхний хэсгээр (news/, videos/, training/, songs/) файлын төрлийг олно */
export function uploadKindOfFolder(folder: string): UploadKind | null {
  const found = Object.entries(UPLOAD_KINDS).find(([, rule]) => rule.folder === folder);
  return found ? (found[0] as UploadKind) : null;
}

/** Хадгалсан файлын хаягаас MIME төрлийг өргөтгөлөөр нь олно (файл дамжуулахад) */
export function contentTypeOfExt(ext: string): string | null {
  for (const rule of Object.values(UPLOAD_KINDS)) {
    const found = Object.entries(rule.types).find(([, value]) => value === ext);
    if (found) return found[0];
  }
  return null;
}
