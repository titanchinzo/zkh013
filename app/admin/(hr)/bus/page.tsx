import { BusPanel } from "@/components/hr/bus-panel";

export default function BusPage() {
  return (
    <div className="space-y-8 max-w-3xl">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Автобус</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Автобусанд суурилуулсан GPS төхөөрөмж байршлаа сервер рүү илгээж, алба хаагчид аппын «Нүүр» хэсгээс газрын зураг
          дээр харна. Автобус бүрд тусдаа хаяг үүсгэж, GPS төхөөрөмждөө тохируулна.
        </p>
      </div>
      <BusPanel />
    </div>
  );
}
