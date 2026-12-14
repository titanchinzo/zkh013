import { Schema, model, models, type InferSchemaType } from "mongoose";
import { PERSONNEL_LIMITS } from "@/lib/hr";

// Зарлан мэдээллийн апп суулгасан утас эсвэл компьютер. Хүн бүр нэг зөвшөөрөгдсөн утас, нэг зөвшөөрөгдсөн компьютертэй
// байж болно — шинэ утас (компьютер), гээсэн утсыг хүний нөөц шийднэ. Төхөөрөмжийг httpOnly cookie-д хадгалсан нууц
// тэмдэгтээр (энд зөвхөн hash нь) таньна.
const DeviceSchema = new Schema(
  {
    userId: { type: String, required: true },
    // phone — утас (түгжээ нь WebAuthn); computer — Windows, Ubuntu компьютер (компьютерийн апп эсвэл хөтөч, түгжээ нь
    // аппын PIN). Бүртгүүлэх үеийн хөтчөөр (user-agent) тогтооно (lib/device.ts deviceKind). Хуучин бичлэгүүд — утас.
    kind: { type: String, enum: ["phone", "computer"], default: "phone" },
    email: { type: String, default: "" },
    // Хүсэлт илгээхдээ бичсэн мэдээлэл — хүний нөөц алба хаагчтай тулгаж зөвшөөрнө
    rank: { type: String, default: "", maxlength: PERSONNEL_LIMITS.rank },
    name: { type: String, required: true, maxlength: PERSONNEL_LIMITS.name },
    position: { type: String, default: "", maxlength: PERSONNEL_LIMITS.position },
    phone: { type: String, default: "" },
    label: { type: String, default: "" },
    tokenHash: { type: String, required: true, unique: true },
    status: { type: String, enum: ["pending", "approved", "rejected", "revoked"], default: "pending" },
    push: {
      type: new Schema(
        { endpoint: { type: String, required: true }, keys: { p256dh: String, auth: String } },
        { _id: false }
      ),
      default: undefined,
    },
    // Утсанд суусан Android аппын хувилбар (улаан дохио дуугүй үед ч дуугарна); вэб апп, iPhone-д байхгүй
    apk: { type: Number },
    // iPhone: Emergency Bypass (lib/bypass.ts) — хэрэглэгчийн тэмдэглэсэн цаг, тэр үеийн дугаарууд; хүний нөөц залгаж шалгасан цаг
    bypass: {
      type: new Schema(
        { numbers: { type: [String], default: [] }, at: { type: Date }, testedAt: { type: Date }, testedBy: { type: String } },
        { _id: false }
      ),
      default: undefined,
    },
    decidedBy: { type: String },
    decidedAt: { type: Date },
    lastSeenAt: { type: Date },
    // Апп түгжээ (WebAuthn): утасны өөрийн түгжээгээр (хурууны хээ, царай, PIN) аппаа нээнэ. Зөвхөн нийтийн
    // түлхүүрийг хадгална — нууц түлхүүр утаснаас гардаггүй. Тохируулаагүй утас аппаа ашиглахгүй (lib/device.ts).
    lock: {
      type: new Schema(
        {
          credentialId: { type: String, required: true },
          publicKey: { type: Buffer, required: true },
          counter: { type: Number, default: 0 },
          transports: { type: [String], default: [] },
          createdAt: { type: Date, default: Date.now },
        },
        { _id: false }
      ),
      default: undefined,
    },
    // Компьютерийн апп түгжээ — 6 оронтой PIN-ийн scrypt hash (PIN өөрөө хадгалагдахгүй). failures — дараалсан буруу
    // оролдлого; PIN_ATTEMPTS хүрмэгц PIN устаж pinReset (тэр цаг) тэмдэглэгдэнэ: хүн и-мэйлээрээ шинээр (тэр цагаас
    // хойш) нэвтэрч байж шинэ PIN тохируулна.
    pin: {
      type: new Schema(
        {
          hash: { type: String, required: true },
          salt: { type: String, required: true },
          failures: { type: Number, default: 0 },
          setAt: { type: Date, default: Date.now },
        },
        { _id: false }
      ),
      default: undefined,
    },
    pinReset: { type: Date },
    // Чатын шифрлэлт (lib/chat-crypto.ts): энэ төхөөрөмжийн RSA-OAEP 3072 нийтийн түлхүүр (SPKI, base64), түүний
    // товч тэмдэг. Нууц түлхүүр төхөөрөмжөөс гардаггүй.
    publicKey: { type: String },
    keyId: { type: String },
    keyAt: { type: Date },
    // Нэг удаагийн WebAuthn challenge (тохируулах эсвэл тайлах үед)
    lockChallenge: { type: String },
    lockChallengeAt: { type: Date },
    // Түгжээ тайлсан хугацаа: httpOnly cookie-ийн hash, ашиглахгүй бол дуусах цаг
    unlockHash: { type: String },
    unlockedUntil: { type: Date },
  },
  { timestamps: true }
);

DeviceSchema.index({ userId: 1, status: 1 });
DeviceSchema.index({ status: 1, createdAt: -1 });

export type Device = InferSchemaType<typeof DeviceSchema>;

export default models.Device || model("Device", DeviceSchema);
