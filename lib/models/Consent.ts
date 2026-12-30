import { Schema, model, models } from "mongoose";

// Аппын хэрэглэгчийн өгсөн зөвшөөрөл: хэн, хэзээ, нууцлалын бодлогын аль хувилбарыг (lib/privacy.ts). Зөвшөөрөл авснаа
// нотлох бүртгэл тул төхөөрөмжийн бичлэгт биш, тусдаа — төхөөрөмж хүчингүй болоход мэдээлэл нь устдаг. Сайтын
// хэрэглэгчийг устгахад хамт устна. «Дурсамж», «Холбоо барих»-ын зөвшөөрөл нь пост, зурвас дотроо хадгалагдана.
const ConsentSchema = new Schema(
  {
    // Clerk userId
    userId: { type: String, required: true },
    version: { type: String, required: true },
    // register — төхөөрөмжөө бүртгүүлэхдээ; home — өмнө нь бүртгүүлсэн хүн аппын «Нүүр»-ээс
    place: { type: String, enum: ["register", "home"], required: true },
  },
  { timestamps: { createdAt: true, updatedAt: false }, versionKey: false }
);

ConsentSchema.index({ userId: 1, version: 1 });

export default models.Consent || model("Consent", ConsentSchema);
