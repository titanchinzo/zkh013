// Сургалтын материалын ангилал (server болон client аль алинд). Бичвэрүүд нь сайтад харагддаг тул монгол
// бичгийн хувилбарыг scripts/mgl-sync.mjs энэ файлаас авч толь бичигт нэмнэ.

export const TRAINING_CATEGORIES = [
  { id: "law", label: "Хууль, эрх зүй" },
  { id: "documents", label: "Бичиг баримт" },
  { id: "professional", label: "Мэргэжлийн бэлтгэл" },
  { id: "physical", label: "Биеийн тамир" },
  { id: "survival", label: "Амьд гарах арга ухаан" },
  { id: "fire", label: "Галын бэлтгэл" },
  { id: "regulations", label: "Монгол Улсын цэргийн нийтлэг дүрэм" },
  { id: "service", label: "Цэргийн алба зохион байгуулах заавар" },
] as const;

export type TrainingCategory = (typeof TRAINING_CATEGORIES)[number]["id"];

// Ангилал оноогоогүй (ангилал нэмэхээс өмнө оруулсан) материал
export const TRAINING_OTHER_LABEL = "Бусад";

export function isTrainingCategory(value: unknown): value is TrainingCategory {
  return TRAINING_CATEGORIES.some((c) => c.id === value);
}

export function trainingCategoryLabel(id: string | null | undefined) {
  return TRAINING_CATEGORIES.find((c) => c.id === id)?.label ?? TRAINING_OTHER_LABEL;
}

/** Материалыг ангиллын дарааллаар бүлэглэнэ (хоосон ангиллыг алгасна, ангилалгүй нь хамгийн сүүлд «Бусад») */
export function groupByCategory<T extends { category?: string | null }>(items: T[]) {
  const groups = TRAINING_CATEGORIES.map((c) => ({
    id: c.id as string,
    label: c.label as string,
    items: items.filter((m) => m.category === c.id),
  }));
  groups.push({ id: "", label: TRAINING_OTHER_LABEL, items: items.filter((m) => !isTrainingCategory(m.category)) });
  return groups.filter((g) => g.items.length > 0);
}
