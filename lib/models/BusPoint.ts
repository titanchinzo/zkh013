import { Schema, model, models } from "mongoose";
import { BUS_TRAIL_KEEP_S } from "@/lib/bus-shared";

// Автобусны явсан зам — газрын зураг дээр сүүлийн хэсгийг шугамаар зурна. Хуучин цэгийг MongoDB өөрөө устгана (TTL).
const BusPointSchema = new Schema(
  {
    bus: { type: Schema.Types.ObjectId, ref: "Bus", required: true },
    lat: { type: Number, required: true },
    lon: { type: Number, required: true },
    speed: Number,
    course: Number,
    // GPS-ийн хэмжсэн цаг
    at: { type: Date, required: true },
  },
  { versionKey: false }
);

BusPointSchema.index({ bus: 1, at: -1 });
BusPointSchema.index({ at: 1 }, { expireAfterSeconds: BUS_TRAIL_KEEP_S });

export default models.BusPoint || model("BusPoint", BusPointSchema);
