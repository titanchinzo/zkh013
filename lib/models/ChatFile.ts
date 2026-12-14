import { Schema, model, models, type InferSchemaType } from "mongoose";

// Чатаар илгээсэн файл. Агуулга нь серверийн хувийн хавтсанд (нийтэд нээгдэхгүй, нэр нь энэ баримтын _id) байна.
// uploading → ready (зурвас илгээгдсэн) → downloaded (хүлээн авагч татаж авмагц файл устна, илгээгч «Татаж авсан»
// гэж харах тул бичлэг нь хэсэг хугацаанд үлдэнэ). expiresAt өнгөрмөгц бичлэг өөрөө устна (TTL), диск дээрх файлыг
// lib/chat-files.ts цэвэрлэнэ.
// Бүлгийн чатын файл: recipient-гүй, group (PersonnelGroup _id) + downloadedBy — татаж авсан гишүүд; бүх гишүүн татмагц
// (эсвэл «Надаас устгах»-аар татгалзмагц) downloaded болж файл устна.
// Олон төхөөрөмж: gotBy — татсан (эсвэл татгалзсан) төхөөрөмжүүд (Device _id); хүлээн авагч(ид)-ын бүх төхөөрөмж авмагц
// файл устна, downloadedAt — хүний чатын файлыг анх татсан цаг (илгээгч «Татаж авсан» гэж харна). lib/chat-delivery.ts
const ChatFileSchema = new Schema(
  {
    sender: { type: String, required: true },
    recipient: { type: String },
    group: { type: String },
    downloadedBy: { type: [String], default: undefined },
    gotBy: { type: [String], default: undefined },
    name: { type: String, required: true, maxlength: 200 },
    size: { type: Number, required: true },
    type: { type: String, default: "", maxlength: 120 },
    status: { type: String, enum: ["uploading", "ready", "downloaded"], default: "uploading" },
    downloadedAt: { type: Date },
    // Шифрлэгдсэн файл: нэр, төрөл нь серверт байхгүй (зурвасын шифрлэгдсэн агуулга дотор), size — шифрлэгдсэн хэмжээ.
    // devices — татах ёстой төхөөрөмжүүд (зурвасыг тайлж чадах хүлээн авагчийн); бүгд авмагц файл устна.
    sealed: { type: Boolean },
    devices: { type: [String], default: undefined },
    expiresAt: { type: Date, required: true },
  },
  { timestamps: true }
);

ChatFileSchema.index({ sender: 1, recipient: 1 });
ChatFileSchema.index({ group: 1 });
ChatFileSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export type ChatFile = InferSchemaType<typeof ChatFileSchema>;

export default models.ChatFile || model("ChatFile", ChatFileSchema);
