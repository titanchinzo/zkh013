import { Schema, model, models } from "mongoose";
import { ACTIVITY_KEEP_DAYS } from "@/lib/activity";

// Үйлдлийн бүртгэл — хэн, хэзээ, юу хийсэн (lib/activity.ts). Зөвхөн нэмэгдэнэ: засах, устгах зам сайтад байхгүй,
// хугацаа нь дуусмагц MongoDB өөрөө устгана (TTL).
const ActivitySchema = new Schema(
  {
    // Хийсэн хүний Clerk userId
    userId: { type: String, required: true },
    // Тухайн үеийн цол нэр, эрх — хожим эрх нь солигдсон, бүртгэл нь устсан ч хэн байсан нь үлдэнэ
    name: { type: String, default: "" },
    role: { type: String, default: "" },
    action: { type: String, required: true },
    target: { type: String, default: "" },
    detail: { type: String, default: "" },
    // Утаснаас эсвэл компьютероос
    device: { type: String, default: "computer" },
  },
  { timestamps: { createdAt: true, updatedAt: false }, versionKey: false }
);

ActivitySchema.index({ createdAt: 1 }, { expireAfterSeconds: ACTIVITY_KEEP_DAYS * 86_400 });
ActivitySchema.index({ userId: 1, _id: -1 });

export default models.Activity || model("Activity", ActivitySchema);
