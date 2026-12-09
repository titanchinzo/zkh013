import { Schema, model, models, type InferSchemaType } from "mongoose";

const TrainingMaterialSchema = new Schema(
  {
    title: { type: String, required: true },
    description: { type: String, default: "" },
    // lib/training-categories.ts-ийн id. Ангилал нэмэхээс өмнө оруулсан материалд хоосон («Бусад»).
    category: { type: String, default: "" },
    // "file": оруулсан баримт бичиг, "video": оруулсан бичлэг, "link": гадны холбоос
    kind: { type: String, enum: ["file", "video", "link"], required: true },
    url: { type: String, required: true },
    fileName: { type: String, default: "" },
    fileExt: { type: String, default: "" },
    fileSize: { type: Number, default: 0 },
    createdBy: { type: String, required: true },
  },
  { timestamps: true }
);

export type TrainingMaterialDoc = InferSchemaType<typeof TrainingMaterialSchema>;

export default models.TrainingMaterial || model("TrainingMaterial", TrainingMaterialSchema);
