"use client";

import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  BookOpen,
  ChevronRight,
  ClipboardList,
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
  type LucideIcon,
} from "lucide-react";
import { formatFileSize, trainingTypeLabel } from "@/lib/training";
import {
  TRAINING_CATEGORIES,
  TRAINING_OTHER_LABEL,
  isTrainingCategory,
  trainingCategoryLabel,
} from "@/lib/training-categories";
import { formatDateTime } from "@/lib/hr";

// Утсан дээрх аппын «Сургалт»: эхлээд бүх ангилал (хоосон нь ч) харагдана, дарахад тухайн ангиллын материал
// (?tab=training&cat=<id> — утасны «Буцах» товч ангилал руу буцаана). Файл, холбоос дарахад нээгдэнэ (файл
// татагдана), бичлэг апп дотроо тоглоно. Материалыг админ сайтаас (/admin/training) оруулна.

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
  physical: Dumbbell,
  survival: Compass,
  fire: Crosshair,
  regulations: BookOpen,
  service: ClipboardList,
  [OTHER]: Folder,
};

const categoryKey = (m: Material) => (isTrainingCategory(m.category) ? m.category : OTHER);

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

export function TrainingList() {
  const [materials, setMaterials] = useState<Material[] | null>(null);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const params = useSearchParams();
  // Ангиллыг апп доторх товчоор нээсэн бол «Буцах» нь түүхээр буцна (үгүй бол ангиллын жагсаалт руу шилжинэ)
  const pushed = useRef(false);

  useEffect(() => {
    fetch("/api/training", { cache: "no-store" })
      .then(async (res) => {
        const body = await res.json().catch(() => null);
        if (!res.ok || !body) setError(body?.error ?? "Материал ачаалж чадсангүй");
        else setMaterials(body.materials ?? []);
      })
      .catch(() => setError("Сервертэй холбогдож чадсангүй"));
  }, []);

  if (!materials) return <p className="text-sm text-muted-foreground">{error || "Ачааллаж байна..."}</p>;

  const hasOther = materials.some((m) => categoryKey(m) === OTHER);
  const categories = [
    ...TRAINING_CATEGORIES.map((c) => ({ key: c.id as string, label: c.label as string })),
    ...(hasOther ? [{ key: OTHER, label: TRAINING_OTHER_LABEL }] : []),
  ];
  const catParam = params.get("cat");
  const current = categories.find((c) => c.key === catParam) ?? null;

  const openCategory = (key: string) => {
    setQuery("");
    pushed.current = true;
    window.history.pushState(null, "", `/app?tab=training&cat=${key}`);
  };
  const back = () => {
    setQuery("");
    if (pushed.current) {
      pushed.current = false;
      window.history.back();
    } else window.history.replaceState(null, "", "/app?tab=training");
  };

  const scope = current ? materials.filter((m) => categoryKey(m) === current.key) : materials;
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
      <MaterialItems items={found} showCategory={!current} />
    </>
  );

  // Нэг ангиллын материал
  if (current) {
    const CategoryIcon = CATEGORY_ICONS[current.key] ?? Folder;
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
        {scope.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border p-8 text-center">
            <Folder className="mx-auto mb-3 size-8 text-muted-foreground" aria-hidden />
            <p className="text-sm text-muted-foreground">Энэ ангилалд одоогоор материал алга байна.</p>
          </div>
        ) : (
          <>
            {searchBox}
            {searching ? results : <MaterialItems items={scope} showCategory={false} />}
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
          {categories.map((c) => {
            const count = materials.filter((m) => categoryKey(m) === c.key).length;
            const Icon = CATEGORY_ICONS[c.key] ?? Folder;
            return (
              <button
                key={c.key}
                type="button"
                onClick={() => openCategory(c.key)}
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
                <span className="block flex-1 text-sm font-semibold leading-snug text-foreground">{c.label}</span>
                <span className="flex w-full items-center justify-between text-xs text-muted-foreground">
                  {count ? `${count} материал` : "Хоосон"}
                  <ChevronRight className="size-4" aria-hidden />
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
