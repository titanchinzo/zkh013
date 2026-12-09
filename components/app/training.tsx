"use client";

import { useEffect, useState } from "react";
import { Download, ExternalLink, FileSpreadsheet, FileText, Film, Link2, Presentation, Search, type LucideIcon } from "lucide-react";
import { formatFileSize, trainingTypeLabel } from "@/lib/training";
import { groupByCategory, isTrainingCategory, trainingCategoryLabel } from "@/lib/training-categories";
import { formatDateTime } from "@/lib/hr";

// Утсан дээрх аппын «Сургалт»: сайтын сургалтын материал (заавар, маягт, баримт бичиг, бичлэг) — ангиллаар шүүнэ.
// Файл, холбоос дарахад нээгдэнэ (файл татагдана), бичлэг апп дотроо тоглоно. Материалыг админ сайтаас
// (/admin/training) оруулна.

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

function meta(m: Material) {
  const link = m.kind === "link";
  return {
    Icon: link ? Link2 : m.kind === "video" ? Film : (ICONS[m.fileExt ?? ""] ?? FileText),
    ActionIcon: link ? ExternalLink : Download,
    type: trainingTypeLabel(m),
  };
}

// Ангилалгүй («Бусад») материалыг шүүх түлхүүр
const OTHER = "other";
const categoryKey = (m: Material) => (isTrainingCategory(m.category) ? m.category : OTHER);

function matches(m: Material, query: string) {
  const q = query.trim().toLowerCase();
  return !q || `${m.title} ${m.description ?? ""}`.toLowerCase().includes(q);
}

export function TrainingList() {
  const [materials, setMaterials] = useState<Material[] | null>(null);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState(""); // "" — бүгд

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
  if (!materials.length) return <p className="text-sm text-muted-foreground">Одоогоор сургалтын материал алга байна.</p>;

  const groups = groupByCategory(materials).map((g) => ({ key: g.id || OTHER, label: g.label, count: g.items.length }));
  const shown = materials.filter((m) => (!category || categoryKey(m) === category) && matches(m, query));
  const chip = (active: boolean) =>
    `shrink-0 rounded-full border px-3 py-1.5 text-sm font-semibold ${
      active ? "border-primary bg-primary text-primary-foreground" : "border-border text-muted-foreground"
    }`;
  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">Цэргийн албанд шаардлагатай заавар, маягт, баримт бичиг, бичлэг ({materials.length})</p>
      {groups.length > 1 && (
        <div className="flex gap-2 overflow-x-auto pb-1" role="group" aria-label="Ангилал">
          <button type="button" aria-pressed={!category} className={chip(!category)} onClick={() => setCategory("")}>
            Бүгд
          </button>
          {groups.map((g) => (
            <button key={g.key} type="button" aria-pressed={category === g.key} className={chip(category === g.key)} onClick={() => setCategory(g.key)}>
              {g.label} <span className="font-normal opacity-80">{g.count}</span>
            </button>
          ))}
        </div>
      )}
      {materials.length > 5 && (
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
      )}
      {shown.length === 0 && <p className="text-sm text-muted-foreground">Хайлтад таарах материал алга.</p>}
      <ul className="space-y-3" aria-label="Сургалтын материал">
        {shown.map((m) => {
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
                  {!category && <span className="font-normal text-muted-foreground">{trainingCategoryLabel(m.category)}</span>}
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
    </div>
  );
}
