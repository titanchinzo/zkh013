import { BusPanel } from "@/components/hr/bus-panel";

export default function BusPage() {
  return (
    <div className="space-y-8 max-w-3xl">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Автобус</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Автобусанд суурилуулсан GPS төхөөрөмж байршлаа сервер рүү илгээж, алба хаагчид аппын «Автобус» хэсгээс газрын зураг
          дээр харна. Автобус бүрд тусдаа хаяг үүсгэж, GPS төхөөрөмждөө тохируулна. Чиглэл үүсгэвэл аппад буудлууд, хуваарь,
          автобус аль буудал руу явж байгаа, хэдэн минутад ирэх нь харагдана.
        </p>
      </div>
      <BusPanel />
    </div>
  );
}
