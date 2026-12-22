import { Schema, model, models } from "mongoose";
import { BUS_LIMITS } from "@/lib/bus-shared";

// Ангийн автобус — дотор нь суурилуулсан GPS төхөөрөмж (эсвэл GPS апп-тай утас) байршлаа /api/bus/<түлхүүр> руу
// илгээнэ. Зөвшөөрөгдсөн утас бүр аппаасаа газрын зураг дээр харна. Хүний нөөц, админ /admin/bus-аас нэмж, засна.
const BusSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: BUS_LIMITS.name },
    // Улсын дугаар
    plate: { type: String, default: "", trim: true, maxlength: BUS_LIMITS.plate },
    // Чиглэл, явах цаг г.м — аппад нэрийн доор харагдана
    note: { type: String, default: "", trim: true, maxlength: BUS_LIMITS.note },
    // Унтраасан автобус аппад харагдахгүй, байршил хүлээж авахгүй
    active: { type: Boolean, default: true },
    // GPS төхөөрөмжийн түлхүүрийн sha256 — түлхүүрийг өөрийг нь хадгалахгүй (үүсгэх, шинэчлэх үед нэг л удаа харуулна)
    tokenHash: { type: String, required: true, unique: true },
    // Хамгийн сүүлийн байршил (GPS-ийн хэмжсэн цагаар хамгийн шинэ нь)
    last: {
      _id: false,
      lat: Number,
      lon: Number,
      // км/ц; төхөөрөмж илгээгээгүй бол байхгүй
      speed: Number,
      // Явж буй чиг, градус (0 — хойд зүг)
      course: Number,
      // GPS-ийн хэмжсэн цаг
      at: Date,
    },
    // Сервер хамгийн сүүлд байршил хүлээн авсан цаг — төхөөрөмж холбогдсон эсэхийг хүний нөөцөд харуулна
    receivedAt: { type: Date },
    createdBy: { type: String, default: "" },
  },
  { timestamps: true }
);

export default models.Bus || model("Bus", BusSchema);
