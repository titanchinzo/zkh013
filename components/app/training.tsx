"use client";

import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  BookOpen,
  ChevronRight,
  Compass,
  Crosshair,
  Download,
  Dumbbell,
  ExternalLink,
  FileSpreadsheet,
  FileText,
  Film,
  Folder,
  Link2,
  Presentation,
  Radio,
  Scale,
  Search,
  Swords,
  Target,
  type LucideIcon,
} from "lucide-react";
import { formatFileSize, trainingTypeLabel } from "@/lib/training";
import {
  TRAINING_CATEGORIES,
  TRAINING_OTHER_LABEL,
  TRAINING_SUBCATEGORIES,
  trainingCategoryOf,
  trainingCategoryLabel,
  trainingParentOf,
} from "@/lib/training-categories";
import { formatDateTime } from "@/lib/hr";

// Утсан дээрх аппын «Сургалт»: эхлээд бүх ангилал (хоосон нь ч) харагдана, дарахад тухайн ангиллын материал
// (?tab=training&cat=<id> — утасны «Буцах» товч ангилал руу буцаана). Файл, холбоос дарахад нээгдэнэ (файл
// татагдана), бичлэг апп дотроо тоглоно. Материалыг админ, нийтлэгч сайтаас (/admin/training) оруулна.

type Material = {
  _id: string;
  title: string;
  description?: string;
  category?: string;
  kind: "file" | "video" | "link";
  url: string;
  fileExt?: string;
  fileSize?: number;
  createdAt: string;
};

// Сайтынхтай ижил (components/training.tsx)
const ICONS: Record<string, LucideIcon> = { ppt: Presentation, pptx: Presentation, xls: FileSpreadsheet, xlsx: FileSpreadsheet };

// Ангилалгүй («Бусад») материалын түлхүүр
const OTHER = "other";

const CATEGORY_ICONS: Record<string, LucideIcon> = {
  law: Scale,
  documents: FileText,
  professional: Radio,
  tactics: Swords,
  "special-tactics": Target,
  physical: Dumbbell,
  survival: Compass,
  fire: Crosshair,
  regulations: BookOpen,
  [OTHER]: Folder,
};

const categoryKey = (m: Material) => trainingCategoryOf(m.category) ?? OTHER;

function meta(m: Material) {
  const link = m.kind === "link";
  return {
    Icon: link ? Link2 : m.kind === "video" ? Film : (ICONS[m.fileExt ?? ""] ?? FileText),
    ActionIcon: link ? ExternalLink : Download,
    type: trainingTypeLabel(m),
  };
}

function matches(m: Material, query: string) {
  const q = query.trim().toLowerCase();
  return !q || `${m.title} ${m.description ?? ""}`.toLowerCase().includes(q);
}

/** Материалын жагсаалт — файл, холбоос дарахад нээгдэнэ, бичлэг энд тоглоно */
function MaterialItems({ items, showCategory }: { items: Material[]; showCategory: boolean }) {
  return (
    <ul className="space-y-3" aria-label="Сургалтын материал">
      {items.map((m) => {
        const { Icon, ActionIcon, type } = meta(m);
        const info = (
          <>
            <span className="flex size-11 shrink-0 items-center justify-center border-2 border-primary bg-primary/10">
              <Icon className="size-5 text-primary" aria-hidden />
            </span>
            <span className="min-w-0 flex-1 space-y-1">
              <span className="block font-semibold leading-snug text-foreground">{m.title}</span>
              {m.description && <span className="block line-clamp-3 text-sm text-muted-foreground">{m.description}</span>}
              <span className="flex flex-wrap items-center gap-x-2 text-xs font-semibold text-primary">
                {m.kind !== "video" && <ActionIcon className="size-3.5" aria-hidden />}
                {type}
                {showCategory && <span className="font-normal text-muted-foreground">{trainingCategoryLabel(m.category)}</span>}
                {m.fileSize ? <span className="font-normal text-muted-foreground">{formatFileSize(m.fileSize)}</span> : null}
                <span className="font-normal text-muted-foreground">{formatDateTime(m.createdAt)}</span>
              </span>
            </span>
          </>
        );
        // Бичлэг апп дотроо тоглоно (бүтэн дэлгэц, гүйлгэх нь тоглуулагчид)
        if (m.kind === "video") {
          return (
            <li key={m._id} className="space-y-3 rounded-xl border border-border bg-card p-4">
              <div className="flex items-start gap-3">{info}</div>
              <video
                src={m.url}
                title={m.title}
                controls
                playsInline
                preload="metadata"
                className="aspect-video w-full rounded-lg bg-black object-contain"
              />
            </li>
          );
        }
        return (
          <li key={m._id}>
            <a
              href={m.url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-start gap-3 rounded-xl border border-border bg-card p-4 active:border-primary"
            >
              {info}
            </a>
          </li>
        );
      })}
    </ul>
  );
}

type Category = { key: string; label: string; parent: string | null };

/** Ангиллын хавтас (материалын тоо, хоосон бол тасархай хүрээтэй) */
function CategoryTile({ category, count, onOpen }: { category: Category; count: number; onOpen: () => void }) {
  const Icon = CATEGORY_ICONS[category.key] ?? Folder;
  return (
    <button
      type="button"
      onClick={onOpen}
      className={`flex min-h-32 flex-col items-start gap-2 rounded-xl border bg-card p-4 text-left active:border-primary ${
        count ? "border-border" : "border-dashed border-border/70"
      }`}
    >
      <span
        className={`flex size-10 items-center justify-center border-2 ${
          count ? "border-primary bg-primary/10" : "border-border bg-muted/40"
        }`}
      >
        <Icon className={`size-5 ${count ? "text-primary" : "text-muted-foreground"}`} aria-hidden />
      </span>
      <span className="block flex-1 text-sm font-semibold leading-snug text-foreground">{category.label}</span>
      <span className="flex w-full items-center justify-between text-xs text-muted-foreground">
        {count ? `${count} материал` : "Хоосон"}
        <ChevronRight className="size-4" aria-hidden />
      </span>
    </button>
  );
}

export function TrainingList() {
  const [materials, setMaterials] = useState<Material[] | null>(null);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const params = useSearchParams();
  // Апп доторх товчоор хэдэн ангилал нээснийг тоолно: «Буцах» нь түүхээр буцна (үгүй бол эцэг ангилал эсвэл
  // ангиллын жагсаалт руу шилжинэ). Утасны «Буцах» (popstate) ч нэгийг хасна.
  const pushed = useRef(0);

  useEffect(() => {
    fetch("/api/training", { cache: "no-store" })
      .then(async (res) => {
        const body = await res.json().catch(() => null);
        if (!res.ok || !body) setError(body?.error ?? "Материал ачаалж чадсангүй");
        else setMaterials(body.materials ?? []);
      })
      .catch(() => setError("Сервертэй холбогдож чадсангүй"));
  }, []);

  useEffect(() => {
    const onPop = () => {
      pushed.current = Math.max(0, pushed.current - 1);
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  if (!materials) return <p className="text-sm text-muted-foreground">{error || "Ачааллаж байна..."}</p>;

  const hasOther = materials.some((m) => categoryKey(m) === OTHER);
  const categories: Category[] = [
    ...TRAINING_CATEGORIES.map((c) => ({ key: c.id as string, label: c.label as string, parent: null })),
    ...TRAINING_SUBCATEGORIES.map((s) => ({ key: s.id as string, label: s.label as string, parent: s.parent as string })),
    ...(hasOther ? [{ key: OTHER, label: TRAINING_OTHER_LABEL, parent: null }] : []),
  ];
  const topLevel = categories.filter((c) => !c.parent);
  const catParam = params.get("cat");
  const current = categories.find((c) => c.key === catParam) ?? null;
  const children = current ? categories.filter((c) => c.parent === current.key) : [];

  // Ангилалд (дэд ангиллуудынх нь хамт) хамаарах материал
  const inCategory = (m: Material, key: string) => {
    const own = categoryKey(m);
    return own === key || trainingParentOf(own) === key;
  };
  const countOf = (key: string) => materials.filter((m) => inCategory(m, key)).length;

  const openCategory = (key: string) => {
    setQuery("");
    pushed.current += 1;
    window.history.pushState(null, "", `/app?tab=training&cat=${key}`);
  };
  const back = () => {
    setQuery("");
    if (pushed.current > 0) window.history.back();
    else window.history.replaceState(null, "", current?.parent ? `/app?tab=training&cat=${current.parent}` : "/app?tab=training");
  };

  const scope = current ? materials.filter((m) => inCategory(m, current.key)) : materials;
  const searchBox =
    scope.length > 5 ? (
      <label className="flex items-center gap-2 rounded-full border border-border bg-muted/40 px-3">
        <Search className="size-4 shrink-0 text-muted-foreground" aria-hidden />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Материал хайх"
          aria-label="Сургалтын материал хайх"
          className="h-10 w-full bg-transparent text-base text-foreground placeholder:text-muted-foreground focus:outline-none"
        />
      </label>
    ) : null;
  const searching = Boolean(query.trim());
  const found = scope.filter((m) => matches(m, query));
  const results = (
    <>
      {found.length === 0 && <p className="text-sm text-muted-foreground">Хайлтад таарах материал алга.</p>}
      <MaterialItems items={found} showCategory={!current || children.length > 0} />
    </>
  );

  // Нэг ангиллын материал (дэд ангилалтай бол эхэнд нь дэд ангиллын хавтаснууд)
  if (current) {
    const CategoryIcon = CATEGORY_ICONS[current.key] ?? Folder;
    const own = materials.filter((m) => categoryKey(m) === current.key);
    return (
      <div className="space-y-4">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={back}
            aria-label="Ангилал руу буцах"
            className="flex size-10 shrink-0 items-center justify-center rounded-full text-foreground active:bg-muted"
          >
            <ArrowLeft className="size-5" aria-hidden />
          </button>
          <CategoryIcon className="size-5 shrink-0 text-primary" aria-hidden />
          <h2 className="min-w-0 flex-1 font-bold leading-snug text-foreground">{current.label}</h2>
          <span className="shrink-0 text-sm text-muted-foreground">{scope.length}</span>
        </div>
        {scope.length === 0 && children.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border p-8 text-center">
            <Folder className="mx-auto mb-3 size-8 text-muted-foreground" aria-hidden />
            <p className="text-sm text-muted-foreground">Энэ ангилалд одоогоор материал алга байна.</p>
          </div>
        ) : (
          <>
            {searchBox}
            {searching ? (
              results
            ) : (
              <>
                {children.length > 0 && (
                  <div className="grid grid-cols-2 gap-3" role="group" aria-label="Дэд ангилал">
                    {children.map((c) => (
                      <CategoryTile key={c.key} category={c} count={countOf(c.key)} onOpen={() => openCategory(c.key)} />
                    ))}
                  </div>
                )}
                <MaterialItems items={own} showCategory={false} />
              </>
            )}
          </>
        )}
      </div>
    );
  }

  // Ангиллууд (хоосон нь ч харагдана) — хайвал бүх материалаас
  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">
        Цэргийн албанд шаардлагатай заавар, маягт, баримт бичиг, бичлэг ({materials.length})
      </p>
      {searchBox}
      {searching ? (
        results
      ) : (
        <div className="grid grid-cols-2 gap-3" role="group" aria-label="Ангилал">
          {topLevel.map((c) => (
            <CategoryTile key={c.key} category={c} count={countOf(c.key)} onOpen={() => openCategory(c.key)} />
          ))}
        </div>
      )}
    </div>
  );
}
