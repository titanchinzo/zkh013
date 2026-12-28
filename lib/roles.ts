export type Role = "admin" | "moderator" | "publisher" | "hr" | null;

export const ROLES = ["admin", "moderator", "publisher", "hr"] as const;

export const ROLE_LABELS: Record<NonNullable<Role>, string> = {
  admin: "Админ",
  moderator: "Хянагч",
  publisher: "Нийтлэгч",
  hr: "Хүний нөөц",
};

export function isRole(value: unknown): value is NonNullable<Role> {
  return ROLES.includes(value as NonNullable<Role>);
}

/** Мэдээг хянаж зөвшөөрөх, татгалзах эрхтэй эсэх (нийтлэгч зөвхөн мэдээ оруулна) */
export function canReview(role: Role) {
  return role === "admin" || role === "moderator";
}

/** Мэдээ оруулж, мэдээний ажлын жагсаалтыг харах эрхтэй эсэх (хүний нөөц мэдээтэй ажиллахгүй) */
export function isNewsRole(role: Role) {
  return role === "admin" || role === "moderator" || role === "publisher";
}

/** Сургалтын материал оруулах, засах, устгах — сургалт бэлтгэлийг хариуцна: админ, нийтлэгч */
export function canManageTraining(role: Role) {
  return role === "admin" || role === "publisher";
}

/** Сайтын «Холбоо барих»-аар ирсэн зурвасыг унших, хариуцах, мэдэгдэл авах — админ, хүний нөөц, нийтлэгч */
export function handlesMessages(role: Role) {
  return role === "admin" || role === "hr" || role === "publisher";
}

/** Алба хаагчдын ирц, харуул, манаа, утасны бүртгэл, зарлан мэдээллийг удирдах эрх — нийтэд биш */
export function isHrRole(role: Role) {
  return role === "admin" || role === "hr";
}

export const SUPER_ADMIN_LABEL = "Супер админ";

/**
 * Супер админ — серверийн .env дэх INITIAL_ADMIN_EMAILS-д бичсэн и-мэйлтэй хүн. Эрх нь «admin» (бүх зүйлийг удирдана),
 * дээр нь админ эрхийг ганцаараа олгож, хасна, үйлдлийн бүртгэлийг (lib/activity.ts) ганцаараа харна. Серверийн
 * тохиргоогоор тогтоогддог тул сайтаас хэн ч түүний эрхийг өөрчилж, хааж, устгаж чадахгүй. Зөвхөн server дээр дуудна.
 */
export function isSuperAdmin(email: string | undefined | null): boolean {
  const owners = (process.env.INITIAL_ADMIN_EMAILS ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  return Boolean(email && owners.includes(email.toLowerCase()));
}

type ClerkPublicMetadata = { role?: string };

/** Хэрэглэгчийн эрх: супер админ бол үргэлж admin, бусад нь Clerk-ийн publicMetadata.role */
export function resolveRole(
  publicMetadata: ClerkPublicMetadata | undefined,
  email: string | undefined | null
): Role {
  if (isSuperAdmin(email)) return "admin";
  const role = publicMetadata?.role;
  return isRole(role) ? role : null;
}
