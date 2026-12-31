import { Schema, model, models } from "mongoose";
import { CHATBOT_LIMITS } from "@/lib/chatbot";

// Чатботын бэлэн хариулт (админ «Чатбот» хуудас)
const AnswerSchema = new Schema(
  {
    question: { type: String, required: true, maxlength: CHATBOT_LIMITS.question },
    keywords: { type: String, default: "", maxlength: CHATBOT_LIMITS.keywords },
    answer: { type: String, required: true, maxlength: CHATBOT_LIMITS.answer },
    link: { type: String, default: "", maxlength: CHATBOT_LIMITS.link },
    suggested: { type: Boolean, default: false },
  },
  { timestamps: true }
);

/** Бэлэн хариултгүй асуултыг ийм хоног хадгална */
export const CHATBOT_KEEP_DAYS = 30;

// Бэлэн хариулт олдоогүй асуулт — ажилтан хариулт нэмэхэд. Хэн асуусныг хадгалахгүй; дугаар, и-мэйлийг арилгасан
// (hidePersonal). Ижил асуулт нэг л мөр
const QuestionSchema = new Schema({
  _id: { type: String, required: true },
  text: { type: String, required: true },
  // Хиймэл оюуны өгсөн хариулт; өгөөгүй бол хоосон
  answer: { type: String, default: "" },
  count: { type: Number, default: 0 },
  lastAt: { type: Date, required: true, expires: CHATBOT_KEEP_DAYS * 24 * 60 * 60 },
});

export const ChatbotAnswer = models.ChatbotAnswer || model("ChatbotAnswer", AnswerSchema);
export const ChatbotQuestion = models.ChatbotQuestion || model("ChatbotQuestion", QuestionSchema);
