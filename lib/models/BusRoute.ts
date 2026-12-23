import { Schema, model, models } from "mongoose";
import { ROUTE_COLORS, ROUTE_LIMITS } from "@/lib/bus-route-shared";

// Автобусны чиглэл — буудлууд (явах дарааллаар), зам дагуух шугам, хуваарь, энэ чиглэлээр явдаг автобус.
// Утасны аппын «Автобус» хэсэгт чиглэл бүр, автобус аль буудал руу явааг харуулна. Хүний нөөц /admin/bus-аас үүсгэнэ.
const BusRouteSchema = new Schema(
  {
    // Тэмдэг дээрх богино дугаар («1», «А»)
    code: { type: String, default: "", trim: true, maxlength: ROUTE_LIMITS.code },
    name: { type: String, required: true, trim: true, maxlength: ROUTE_LIMITS.name },
    color: { type: String, default: ROUTE_COLORS[0].value },
    note: { type: String, default: "", trim: true, maxlength: ROUTE_LIMITS.note },
    stops: { type: [{ _id: false, name: String, lat: Number, lon: Number }], default: [] },
    // [өргөрөг, уртраг][] — хоосон бол буудлуудыг шулуунаар холбоно
    path: { type: [[Number]], default: [] },
    // Эхний буудлаас явах, эцсийн буудлаас буцах цаг ("07:30")
    times: { type: [String], default: [] },
    returnTimes: { type: [String], default: [] },
    bus: { type: Schema.Types.ObjectId, ref: "Bus", default: null },
    // Унтраасан чиглэл аппад харагдахгүй
    active: { type: Boolean, default: true },
    createdBy: { type: String, default: "" },
  },
  { timestamps: true }
);

export default models.BusRoute || model("BusRoute", BusRouteSchema);
