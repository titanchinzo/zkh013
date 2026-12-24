import { MessagesPanel } from "@/components/messages-panel";

export default function MessagesPage() {
  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Ирсэн зурвас</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Сайтын «Холбоо барих» маягтаар иргэдийн илгээсэн зурвас. Хариуг илгээгчийн утас (үлдээсэн бол), и-мэйлээр
          өгнө. Админ, хүний нөөц, нийтлэгч хамт хариуцна: нэг нь «Уншсан» болгоход бусдад нь ч уншсан гэж харагдана.
          Шинэ зурвас ирэхэд тэдний утсанд (аппын мэдэгдлээ асаасан бол) мэдэгдэл очих бөгөөд утсан дээрх аппаасаа ч
          уншиж болно.
        </p>
      </div>
      <MessagesPanel />
    </div>
  );
}
