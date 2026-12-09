// Сургалтын материалын ангилал (server болон client аль алинд). Бичвэрүүд нь сайтад харагддаг тул монгол
// бичгийн хувилбарыг scripts/mgl-sync.mjs энэ файлаас авч толь бичигт нэмнэ.

export const TRAINING_CATEGORIES = [
  { id: "law", label: "Хууль, эрх зүй" },
  { id: "documents", label: "Бичиг баримт" },
  { id: "professional", label: "Мэргэжлийн бэлтгэл" },
  { id: "physical", label: "Биеийн тамир" },
  { id: "survival", label: "Амьд гарах арга ухаан" },
  { id: "fire", label: "Галын бэлтгэл" },
  // Монгол Улсын цэргийн нийтлэг дүрэм, Цэргийн алба зохион байгуулах заавар — нэг хавтас
  { id: "regulations", label: "МУ-ын ЦНД ЦАЗБЗ" },
] as const;

export type TrainingCategory = (typeof TRAINING_CATEGORIES)[number]["id"];

// Нэгтгэсэн ангилал: «Цэргийн алба зохион байгуулах заавар» (service) нь «МУ-ын ЦНД ЦАЗБЗ»-д орсон. Өмнө нь
// оруулсан материал өгөгдлийн санд хуучин кодтойгоо үлдэх тул уншихдаа шинэ рүү нь хөрвүүлнэ.
const MERGED: Record<string, TrainingCategory> = { service: "regulations" };

// Ангилал оноогоогүй (ангилал нэмэхээс өмнө оруулсан) материал
export const TRAINING_OTHER_LABEL = "Бусад";

export function isTrainingCategory(value: unknown): value is TrainingCategory {
  return TRAINING_CATEGORIES.some((c) => c.id === value);
}

/** Материалын ангилал (нэгтгэсэн хуучин кодыг шинэ рүү нь), ангилалгүй бол null */
export function trainingCategoryOf(value: unknown): TrainingCategory | null {
  if (isTrainingCategory(value)) return value;
  return typeof value === "string" ? (MERGED[value] ?? null) : null;
}

export function trainingCategoryLabel(id: string | null | undefined) {
  const category = trainingCategoryOf(id);
  return TRAINING_CATEGORIES.find((c) => c.id === category)?.label ?? TRAINING_OTHER_LABEL;
}

/** Материалыг ангиллын дарааллаар бүлэглэнэ (хоосон ангиллыг алгасна, ангилалгүй нь хамгийн сүүлд «Бусад») */
export function groupByCategory<T extends { category?: string | null }>(items: T[]) {
  const groups = TRAINING_CATEGORIES.map((c) => ({
    id: c.id as string,
    label: c.label as string,
    items: items.filter((m) => trainingCategoryOf(m.category) === c.id),
  }));
  groups.push({ id: "", label: TRAINING_OTHER_LABEL, items: items.filter((m) => !trainingCategoryOf(m.category)) });
  return groups.filter((g) => g.items.length > 0);
}
