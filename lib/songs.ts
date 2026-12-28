// Баярын дууны файл — server болон client аль алинд ажиллана (админы «Баяр, дуу» хуудас)

export const SONG_TYPES: Record<string, string> = { "audio/mpeg": "mp3", "audio/mp4": "m4a" };
// Утасны интернэтээр татагдах тул хэт том файл биш; 320 kbps-ийн 12 минут орчим
export const SONG_MAX_MB = 30;
export const SONG_ACCEPT = [...Object.keys(SONG_TYPES), ".mp3", ".m4a"].join(",");
export const SONG_NAME_MAX = 120;

/**
 * Файлын эхний байтуудаар: MP3 (ID3 шошготой эсвэл шууд MPEG Layer III) эсвэл M4A (ftyp). Нэр, өргөтгөлд нь итгэхгүй —
 * интернэтээс татсан «.mp3» нь үнэндээ M4A эсвэл WebM байх нь олонтаа.
 */
export function songType(b: Uint8Array): "audio/mpeg" | "audio/mp4" | null {
  const ascii = (from: number, to: number) => String.fromCharCode(...b.subarray(from, to));
  if (ascii(0, 3) === "ID3" || (b[0] === 0xff && (b[1] & 0xe6) === 0xe2)) return "audio/mpeg";
  return ascii(4, 8) === "ftyp" ? "audio/mp4" : null;
}

/** Дууны, дуучны нэр: мөр шилжүүлэлт, илүү зайгүй; бичвэр биш бол хоосон */
export const cleanSongName = (value: unknown) =>
  typeof value === "string" ? value.replace(/\s+/g, " ").trim().slice(0, SONG_NAME_MAX).trim() : "";

/** «Хурд — Шинэ жил»; дуучныг нь бичээгүй бол зөвхөн нэр */
export const songLabel = (song: { title: string; artist?: string }) => (song.artist ? `${song.artist} — ${song.title}` : song.title);

/** Файлын нэрнээс: «Hurd - Shine Jil (Official Music Video).mp3» → Hurd, Shine Jil */
export function songNameOf(fileName: string): { artist: string; title: string } {
  const name = fileName
    .replace(/\.[a-z0-9]{2,4}$/i, "")
    .replace(/_/g, " ")
    .replace(/[([{][^)\]}]*[)\]}]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  const [, artist, title] = /^(.+?)\s+[-–—]\s+(.+)$/.exec(name) ?? [];
  return title ? { artist: cleanSongName(artist), title: cleanSongName(title) } : { artist: "", title: cleanSongName(name) };
}
