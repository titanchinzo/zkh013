"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Input, Textarea } from "@/components/ui/input";
import { uploadFile } from "@/lib/upload-client";
import { NEWS_VIDEO_ACCEPT, NEWS_VIDEO_MAX_MB, NEWS_VIDEO_TYPES } from "@/lib/uploads";
import { TRAINING_CATEGORIES, trainingSubcategoriesOf } from "@/lib/training-categories";
import {
  TRAINING_FILE_TYPES,
  TRAINING_MAX_MB,
  formatFileSize,
  trainingExtOf,
  trainingTypeLabel,
  type TrainingKind,
} from "@/lib/training";

export type TrainingMaterialValues = {
  _id?: string;
  title: string;
  description: string;
  category: string;
  kind: TrainingKind;
  url: string;
  fileName: string;
  fileExt: string;
  fileSize: number;
};

const EMPTY: TrainingMaterialValues = {
  title: "",
  description: "",
  category: "",
  kind: "file",
  url: "",
  fileName: "",
  fileExt: "",
  fileSize: 0,
};

const ACCEPT = Object.keys(TRAINING_FILE_TYPES)
  .map((ext) => `.${ext}`)
  .join(",");

type UploadedFile = Pick<TrainingMaterialValues, "url" | "fileName" | "fileExt" | "fileSize">;

/** Бичлэгийн MIME төрөл (зарим browser .mov-ийн төрлийг хоосон өгдөг тул өргөтгөлөөр нь) */
function videoTypeOf(file: File) {
  if (NEWS_VIDEO_TYPES[file.type]) return file.type;
  const ext = file.name.split(".").pop()?.toLowerCase();
  return Object.entries(NEWS_VIDEO_TYPES).find(([, value]) => value === ext)?.[0] ?? null;
}

const KIND_TABS: { kind: TrainingKind; label: string }[] = [
  { kind: "file", label: "Файл оруулах" },
  { kind: "video", label: "Бичлэг оруулах" },
  { kind: "link", label: "Холбоос" },
];

export function TrainingMaterialForm({ initial }: { initial?: TrainingMaterialValues }) {
  const router = useRouter();
  const start = initial ?? EMPTY;
  const [kind, setKind] = useState<TrainingKind>(start.kind);
  // Файл, бичлэгийг тусад нь хадгална — төрлөө сольж буцахад оруулсан нь алга болохгүй
  const [file, setFile] = useState<UploadedFile | null>(start.kind === "file" && start.url ? start : null);
  const [video, setVideo] = useState<UploadedFile | null>(start.kind === "video" && start.url ? start : null);
  const [linkUrl, setLinkUrl] = useState(start.kind === "link" ? start.url : "");
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const videoInput = useRef<HTMLInputElement>(null);
  const uploading = progress !== null;

  async function upload(run: () => Promise<void>, input: HTMLInputElement | null) {
    setProgress(0);
    try {
      await run();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Файл оруулахад алдаа гарлаа");
    } finally {
      setProgress(null);
      if (input) input.value = "";
    }
  }

  async function handleFile(picked: File) {
    setError("");
    const ext = trainingExtOf(picked.name);
    if (!ext) {
      setError("Зөвхөн PDF, Word, PowerPoint, Excel файл оруулна уу");
      return;
    }
    if (picked.size > TRAINING_MAX_MB * 1024 * 1024) {
      setError(`Файлын хэмжээ ${TRAINING_MAX_MB}MB-аас ихгүй байх ёстой`);
      return;
    }
    await upload(
      async () => {
        const url = await uploadFile("training", picked, TRAINING_FILE_TYPES[ext].mime, setProgress);
        setFile({ url, fileName: picked.name, fileExt: ext, fileSize: picked.size });
      },
      fileInput.current
    );
  }

  async function handleVideo(picked: File) {
    setError("");
    const type = videoTypeOf(picked);
    if (!type) {
      setError("Зөвхөн MP4, WebM, MOV бичлэг оруулна уу");
      return;
    }
    if (picked.size > NEWS_VIDEO_MAX_MB * 1024 * 1024) {
      setError(`Бичлэгийн хэмжээ ${NEWS_VIDEO_MAX_MB / 1024}GB-аас ихгүй байх ёстой`);
      return;
    }
    await upload(
      async () => {
        const url = await uploadFile("training-video", picked, type, setProgress);
        setVideo({ url, fileName: picked.name, fileExt: NEWS_VIDEO_TYPES[type], fileSize: picked.size });
      },
      videoInput.current
    );
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    const form = new FormData(e.currentTarget);
    if (!form.get("category")) {
      setError("Ангиллаа сонгоно уу");
      return;
    }
    if (kind === "file" && !file) {
      setError("Файлаа сонгож оруулна уу");
      return;
    }
    if (kind === "video" && !video) {
      setError("Бичлэгээ сонгож оруулна уу");
      return;
    }

    const payload = {
      title: form.get("title"),
      description: form.get("description"),
      category: form.get("category"),
      kind,
      ...(kind === "file" ? file : kind === "video" ? video : { url: linkUrl }),
    };

    setSubmitting(true);
    const res = await fetch(initial?._id ? `/api/training/${initial._id}` : "/api/training", {
      method: initial?._id ? "PUT" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    setSubmitting(false);
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error ?? "Алдаа гарлаа");
      return;
    }
    router.push("/admin/training");
    router.refresh();
  }

  const tabClass = (active: boolean) =>
    `px-4 h-10 rounded-md text-sm font-semibold border transition-colors ${
      active
        ? "bg-primary text-primary-foreground border-primary"
        : "border-border text-muted-foreground hover:text-foreground"
    }`;
  const pickClass =
    "px-4 h-10 rounded-md border border-primary text-primary text-sm font-semibold hover:bg-primary/10 disabled:opacity-50";

  const fileSummary = (f: UploadedFile, k: TrainingKind) => (
    <div className="rounded-md border border-border bg-muted/40 px-4 py-3 text-sm">
      <span className="font-semibold text-primary mr-2">{trainingTypeLabel({ kind: k, fileExt: f.fileExt })}</span>
      <span className="text-foreground break-all">{f.fileName || "Файл"}</span>
      {f.fileSize > 0 && <span className="text-muted-foreground ml-2">{formatFileSize(f.fileSize)}</span>}
    </div>
  );

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="block text-sm font-semibold text-foreground mb-2">Гарчиг</label>
        <Input name="title" defaultValue={start.title} required />
      </div>
      <div>
        <label htmlFor="training-category" className="block text-sm font-semibold text-foreground mb-2">
          Ангилал
        </label>
        <select
          id="training-category"
          name="category"
          defaultValue={start.category}
          required
          className="h-10 w-full rounded-md border border-border bg-background px-3 text-sm text-foreground outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
        >
          <option value="">Ангилал сонгох</option>
          {TRAINING_CATEGORIES.map((c) => [
            <option key={c.id} value={c.id}>
              {c.label}
            </option>,
            // Дэд ангилал эцгийнхээ доор
            ...trainingSubcategoriesOf(c.id).map((s) => (
              <option key={s.id} value={s.id}>
                {c.label} › {s.label}
              </option>
            )),
          ])}
        </select>
      </div>
      <div>
        <label className="block text-sm font-semibold text-foreground mb-2">Тайлбар (заавал биш)</label>
        <Textarea name="description" defaultValue={start.description} className="min-h-24" />
      </div>

      <div className="space-y-3">
        <label className="block text-sm font-semibold text-foreground">Материал</label>
        <div className="flex flex-wrap gap-2">
          {KIND_TABS.map((tab) => (
            <button key={tab.kind} type="button" className={tabClass(kind === tab.kind)} onClick={() => setKind(tab.kind)}>
              {tab.label}
            </button>
          ))}
        </div>

        {kind === "file" && (
          <div className="space-y-3">
            <input
              ref={fileInput}
              type="file"
              accept={ACCEPT}
              className="hidden"
              onChange={(e) => {
                const picked = e.target.files?.[0];
                if (picked) handleFile(picked);
              }}
            />
            {file && fileSummary(file, "file")}
            <button type="button" disabled={uploading} onClick={() => fileInput.current?.click()} className={pickClass}>
              {uploading ? `Оруулж байна... ${progress}%` : file ? "Өөр файл сонгох" : "Компьютерээс файл сонгох"}
            </button>
            <p className="text-xs text-muted-foreground">
              PDF, Word, PowerPoint, Excel · {TRAINING_MAX_MB}MB хүртэл
            </p>
          </div>
        )}

        {kind === "video" && (
          <div className="space-y-3">
            <input
              ref={videoInput}
              type="file"
              accept={NEWS_VIDEO_ACCEPT}
              className="hidden"
              onChange={(e) => {
                const picked = e.target.files?.[0];
                if (picked) handleVideo(picked);
              }}
            />
            {video && (
              <>
                {fileSummary(video, "video")}
                <video
                  src={video.url}
                  controls
                  playsInline
                  preload="metadata"
                  className="aspect-video w-full rounded-md border border-border bg-black object-contain"
                />
              </>
            )}
            <button type="button" disabled={uploading} onClick={() => videoInput.current?.click()} className={pickClass}>
              {uploading ? `Оруулж байна... ${progress}%` : video ? "Өөр бичлэг сонгох" : "Компьютерээс бичлэг сонгох"}
            </button>
            <p className="text-xs text-muted-foreground">
              MP4, WebM, MOV · {NEWS_VIDEO_MAX_MB / 1024}GB хүртэл. Том бичлэг хэсэгчлэн орно — сүлжээ тасарвал
              тасарсан газраасаа үргэлжилнэ.
            </p>
          </div>
        )}

        {kind === "link" && (
          <Input value={linkUrl} onChange={(e) => setLinkUrl(e.target.value)} placeholder="https://..." type="url" />
        )}
      </div>

      {error && <p className="text-sm text-red-400">{error}</p>}
      <button
        type="submit"
        disabled={submitting || uploading}
        className="px-6 h-10 rounded-md bg-primary text-primary-foreground font-semibold disabled:opacity-50"
      >
        {submitting ? "Хадгалж байна..." : "Хадгалах"}
      </button>
    </form>
  );
}
