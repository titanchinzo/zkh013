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

// Дэд ангилал: эцэг ангиллынхаа дотор харагдана (утсан дээр хавтас дотор хавтас, сайтад эцгийнхээ дараа)
export const TRAINING_SUBCATEGORIES = [
  { id: "tactics", label: "Тактик", parent: "professional" },
  { id: "special-tactics", label: "Тусгай тактик", parent: "professional" },
] as const;

type TopCategory = (typeof TRAINING_CATEGORIES)[number]["id"];
export type TrainingCategory = TopCategory | (typeof TRAINING_SUBCATEGORIES)[number]["id"];

type CategoryInfo = { id: TrainingCategory; label: string; parent?: TopCategory };

// Бүх ангилал дарааллаараа: эцэг ангилал бүрийн дараа дэд ангиллууд нь
const ORDERED: readonly CategoryInfo[] = TRAINING_CATEGORIES.flatMap((c): CategoryInfo[] => [
  c,
  ...TRAINING_SUBCATEGORIES.filter((s) => s.parent === c.id),
]);

// Нэгтгэсэн ангилал: «Цэргийн алба зохион байгуулах заавар» (service) нь «МУ-ын ЦНД ЦАЗБЗ»-д орсон. Өмнө нь
// оруулсан материал өгөгдлийн санд хуучин кодтойгоо үлдэх тул уншихдаа шинэ рүү нь хөрвүүлнэ.
const MERGED: Record<string, TrainingCategory> = { service: "regulations" };

// Ангилал оноогоогүй (ангилал нэмэхээс өмнө оруулсан) материал
export const TRAINING_OTHER_LABEL = "Бусад";

export function isTrainingCategory(value: unknown): value is TrainingCategory {
  return ORDERED.some((c) => c.id === value);
}

/** Дэд ангиллын эцэг ангилал (дэд биш бол null) */
export function trainingParentOf(id: string | null | undefined): TopCategory | null {
  return ORDERED.find((c) => c.id === id)?.parent ?? null;
}

/** Эцэг ангиллын дэд ангиллууд */
export function trainingSubcategoriesOf(parent: string) {
  return TRAINING_SUBCATEGORIES.filter((s) => s.parent === parent);
}

/** Материалын ангилал (нэгтгэсэн хуучин кодыг шинэ рүү нь), ангилалгүй бол null */
export function trainingCategoryOf(value: unknown): TrainingCategory | null {
  if (isTrainingCategory(value)) return value;
  return typeof value === "string" ? (MERGED[value] ?? null) : null;
}

export function trainingCategoryLabel(id: string | null | undefined) {
  const category = trainingCategoryOf(id);
  return ORDERED.find((c) => c.id === category)?.label ?? TRAINING_OTHER_LABEL;
}

/**
 * Материалыг ангиллын дарааллаар бүлэглэнэ (хоосон ангиллыг алгасна, ангилалгүй нь хамгийн сүүлд «Бусад»).
 * Дэд ангилал эцгийнхээ дараа ирнэ; parent нь эцэг ангиллын нэр (гарчигт «Мэргэжлийн бэлтгэл · Тактик»).
 */
export function groupByCategory<T extends { category?: string | null }>(items: T[]) {
  const groups = ORDERED.map((c) => ({
    id: c.id as string,
    label: c.label,
    parent: c.parent ? trainingCategoryLabel(c.parent) : "",
    items: items.filter((m) => trainingCategoryOf(m.category) === c.id),
  }));
  groups.push({ id: "", label: TRAINING_OTHER_LABEL, parent: "", items: items.filter((m) => !trainingCategoryOf(m.category)) });
  return groups.filter((g) => g.items.length > 0);
}
