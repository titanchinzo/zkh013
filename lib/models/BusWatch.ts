import { Schema, model, models } from "mongoose";

// «Автобус ойртлоо» — алба хаагчийн сонгосон буудал (чиглэл бүрд нэг). Автобус тэр буудалд lead минутын зайд ирэхэд
// утсанд нь мэдэгдэл очно (lib/bus-watch.ts). Утасны аппын чиглэлийн дэлгэцээс өөрөө тохируулна.
const BusWatchSchema = new Schema(
  {
    userId: { type: String, required: true },
    route: { type: Schema.Types.ObjectId, ref: "BusRoute", required: true },
    // Буудлын нэр ба сонгох үеийн индекс — хүний нөөц дарааллыг өөрчилбөл нэрээр нь олно
    stop: { type: String, required: true },
    index: { type: Number, default: 0 },
    lead: { type: Number, default: 5 },
    dir: { type: String, enum: ["both", "forward", "reverse"], default: "both" },
    // Мэдэгдэхэд бэлэн — мэдэгдсэний дараа автобус буудлыг өнгөрөх, эргэх хүртэл дахин мэдэгдэхгүй
    armed: { type: Boolean, default: true },
    notifiedAt: { type: Date, default: null },
    notifiedReverse: { type: Boolean, default: false },
  },
  { timestamps: true }
);
BusWatchSchema.index({ userId: 1, route: 1 }, { unique: true });
BusWatchSchema.index({ route: 1 });

export default models.BusWatch || model("BusWatch", BusWatchSchema);
