import { Schema, model, models } from "mongoose";

// Админы оруулсан баярын дуу (lib/festive-settings.ts). Аль баярт тоглохыг Setting «festive»-д хадгална.
const SongSchema = new Schema(
  {
    title: { type: String, required: true, maxlength: 120 },
    artist: { type: String, default: "", maxlength: 120 },
    // lib/storage.ts-ийн хаяг: /uploads/songs/<файл> (Vercel дээр Blob-ийн хаяг)
    url: { type: String, required: true, unique: true },
    size: { type: Number, default: 0 },
    // Оруулсан админы Clerk userId
    createdBy: { type: String, default: "" },
  },
  { timestamps: true }
);

export default models.Song || model("Song", SongSchema);
