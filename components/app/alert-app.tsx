"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { BellOff, Bus, Globe, GraduationCap, House, MessageCircle, Phone, Shield } from "lucide-react";
import { ensureDeviceKey, openPreview, type SealedPreview } from "@/lib/chat-crypto";
import { rewrapPending } from "@/lib/chat-secure";
import { Input } from "@/components/ui/input";
import { RankSelect } from "@/components/hr/rank-select";
import {
  DUTY_LABEL,
  DUTY_REMINDER_TEXT,
  formatDateTime,
  formatDay,
  formatPhone,
  formatWeek,
  relativeDay,
  todayUb,
  type AlertLevel,
} from "@/lib/hr";
import { POLL_MS } from "@/lib/chat-shared";
import { InstallSteps, useInstall } from "@/components/app/install";
import { Avatar } from "@/components/app/avatar";
import { ChatList, Conversation } from "@/components/app/chat";
import { NewsDetail, NewsList, NewsWrite } from "@/components/app/news";
import { SiteFrame } from "@/components/app/site-frame";
import { TrainingList } from "@/components/app/training";
import { isNewsRole, type Role } from "@/lib/roles";
import { Directory } from "@/components/app/directory";
import { DeviceRequests } from "@/components/app/device-requests";
import { InboxCard, InboxScreen } from "@/components/app/inbox";
import { ActivityCard, ActivityScreen } from "@/components/app/activity";
import { AlertManager, DutyManager, HrTools, MANAGE_VIEWS, ReadinessManager, type ManageView } from "@/components/app/manage";
import { IphoneBypassSection, type BypassInfo } from "@/components/app/iphone-bypass";
import { LOCK_EVENT, LockScreen, PinLockScreen, inLockCeremony } from "@/components/app/app-lock";
import { desktopApp, onAppMessage } from "@/lib/desktop-client";
import { AlarmBanner, AlarmScreen, AlarmTest } from "@/components/app/alarm";
import { AndroidAppSection, rememberAndroidApp } from "@/components/app/android-app";
import { ANDROID_APP } from "@/lib/android-app";
import { DESKTOP_APP } from "@/lib/desktop-app";
import { DesktopBrowserSignIn } from "@/components/app/desktop-login";
import { useDesktopLayout } from "@/lib/use-desktop-layout";
import { ALERT_LEVEL_EDGE, AlertLevelBadge } from "@/components/alert-level";
import { usePolling } from "@/lib/use-polling";
import { BusScreen, BusTab, RouteScreen } from "@/components/app/bus";
import { Screen } from "@/components/app/screen";
import { FestiveCap, FestiveCard, FestivePhoto, FestiveWelcome } from "@/components/festive/app";
import { FestiveGarland, FestiveSky } from "@/components/festive/decor";
import { HolidayStory } from "@/components/festive/history";
import { FestiveMusic } from "@/components/festive/music";
import { ConsentCheck } from "@/components/consent-check";
import { ConsentCard, PrivacyScreen } from "@/components/app/privacy";
import { clearChatHistory } from "@/lib/chat-store";
import { closeNotifications } from "@/lib/notifications";
import type { Festive } from "@/lib/festive";
import { historyId, type HistoryId } from "@/lib/holiday-history";
import { OPEN_SNOW } from "@/lib/in-app";
import { useSnowGame } from "@/lib/use-festive";

// Шинэ жилийн тоглоомыг нээхэд л ачаална
const SnowGame = dynamic(() => import("@/components/snow/snow-game").then((m) => m.SnowGame), { ssr: false });

type DeviceStatus = "pending" | "approved" | "rejected" | "revoked";
// direct — урилгаар орж ирсэн тул бүртгэл хүний нөөцийн зөвшөөрөлгүй шууд идэвхжинэ
// lock — зөвшөөрөгдсөн төхөөрөмжийн апп түгжээ: setup (тохируулаагүй), locked, open (сервер дээр тайлсан), off (туршилтад),
// reset (компьютерийн PIN-ийг 5 удаа буруу оруулсан — и-мэйлээр нэвтэрч шинэ PIN тохируулна)
// kind — утас эсвэл компьютер: компьютерийн түгжээ нь PIN (хурууны хээ, царай байхгүй)
// alarm — хүлээн аваагүй улаан мэдээлэл (түгжээтэй үед дохио өгөхөд)
type LockState = "off" | "setup" | "locked" | "open" | "reset";
type DeviceKind = "phone" | "computer";
type Profile = { rank: string; name: string; position: string; phone: string };

type DeviceInfo = {
  signedIn: boolean;
  direct: boolean;
  // Хүний нөөцөд бүртгэлтэй бол (маягт асуухгүй), админ/хүний нөөцийн компьютер шууд идэвхжих эсэх
  profile?: Profile | null;
  selfApprove?: boolean;
  kind: DeviceKind;
  device: { status: DeviceStatus; rank: string; name: string; kind?: DeviceKind } | null;
  lock: LockState | null;
  alarm: { id: string; title: string } | null;
  // Чатын шифрлэлт: зөвшөөрөгдсөн төхөөрөмжийн эзэн, серверт бүртгэгдсэн түлхүүрийн тэмдэг (lib/chat-crypto.ts)
  key?: { userId: string; id: string | null } | null;
};

// Файл, зураг сонгох (камер) цонх нээхэд апп далд ордог — ийм богино хугацаанд түгжихгүй
const PICKER_GRACE_MS = 3000;
type Person = {
  rank: string;
  name: string;
  position: string;
  phone: string;
  photo: string;
  canRegister: boolean;
};
type Feed = {
  person: Person | null;
  // Нууцлалын бодлогын одоогийн хувилбарыг зөвшөөрсөн эсэх
  consent: boolean;
  pushEnabled: boolean;
  // Яаралтай үед залгах дугаар, iPhone-ы тохиргоо (хүний нөөц дугаараа оруулаагүй бол null)
  bypass?: BypassInfo | null;
  // endsAt — энэ цагт автоматаар устна (хугацаатай болохоос өмнөх мэдээлэлд null)
  alerts: {
    id: string;
    title: string;
    body: string;
    level: AlertLevel;
    // Улаан дохио өгөх эсэх (хүний нөөц энэ хүнд дохио илгээхгүй гэж тэмдэглэсэн бол false)
    rings: boolean;
    startsAt: string;
    endsAt: string | null;
    edited: boolean;
    acked: boolean;
  }[];
  nextDuty: string | null;
  weeks: { start: string; days: { date: string; people: { name: string; me: boolean }[] }[] }[];
  // «Мэдээ»-ний тэмдэг: хянагчид хяналт хүлээж буй мэдээ, бусдад хамгийн сүүлийн мэдээний огноо
  news?: { pending: number; latestAt: string | null; role?: Role };
  // «Сургалт»-ын тэмдэг: хамгийн сүүлд нэмсэн сургалтын материалын огноо
  training?: { latestAt: string | null };
  // Шийдвэр хүлээж буй утасны хүсэлтийн тоо — зөвхөн хүний нөөц, админд (бусдад байхгүй)
  requests?: number;
  // Сайтаар ирсэн, уншаагүй зурвасын тоо — зөвхөн хариуцдаг хүнд: админ, хүний нөөц, нийтлэгч (бусдад байхгүй)
  messages?: number;
  // Өнөөдөр бүртгэгдсэн үйлдлийн тоо — зөвхөн супер админд (бусдад байхгүй)
  activity?: number;
};

const button = "w-full h-11 rounded-md bg-primary text-primary-foreground font-semibold disabled:opacity-50";
const secondary = "w-full h-11 rounded-md border border-border text-foreground font-semibold flex items-center justify-center";

function urlBase64ToUint8Array(base64: string) {
  const padded = (base64 + "=".repeat((4 - (base64.length % 4)) % 4)).replace(/-/g, "+").replace(/_/g, "/");
  return Uint8Array.from(atob(padded), (c) => c.charCodeAt(0));
}

// «Нүүр» — зарлан мэдээлэл, харуулын хуваарь, бүртгэл; «Сайт» — ангийн вэб сайт утсан дээр харагддаг шигээ (?tab=news),
// мэдээ хянагч, нийтлэгчид «Мэдээ удирдах» — хянах, бичих (?tab=news&list=1, ?news=<id>, ?write=new|<id>); «Сургалт» — сургалтын материал (?tab=training); «Чат» — алба хаагчид хоорондоо (?tab=chat, ?chat=<userId>); «Утас» — утасны жагсаалт (?tab=phones);
// хүний нөөц, админд «Нүүр»-ээс манаа томилох, зарлан мэдээлэх, дохионы бэлэн байдал (?manage=duty|alerts|ready);
// админ, хүний нөөц, нийтлэгчид сайтаар ирсэн зурвас (?inbox=1); супер админд үйлдлийн бүртгэл (?activity=1, зөвхөн
// устгасан ?activity=removed);
// «Автобус» — чиглэлүүд, автобусны байршил (?tab=bus, чиглэл ?route=<id>, чиглэлгүй автобус ?bus=<id>);
// «Цасны тулаан» — шинэ жилийн тоглоом (?snow=1, хамт олны урилга ?snow=<код>); баярын түүх (?bayar=<баяр>)
type Tab = "home" | "news" | "training" | "chat" | "phones" | "bus";
const TITLES: Record<Tab, string> = {
  home: "Зарлан мэдээлэх",
  news: "Мэдээ",
  training: "Сургалтын материал",
  chat: "Чат",
  phones: "Утасны жагсаалт",
  bus: "Автобус",
};

/** Мэдэгдэл дарахад (апп нээлттэй үед) service worker эсвэл компьютерийн аппаас ирэх мессежийн нээх хаяг */
const openedUrl = (data: { type?: unknown; url?: unknown } | null) =>
  data?.type === "open" && typeof data.url === "string" && data.url.startsWith("/app") ? data.url : null;

export function AlertApp() {
  const [info, setInfo] = useState<DeviceInfo | null>(null);
  useDesktopSecrets(info?.key?.userId ?? null);
  const params = useSearchParams();
  const chatWith = params.get("chat");
  const newsId = params.get("news");
  const write = params.get("write");
  // «Мэдээ удирдах» жагсаалт (хянах, бичих) — үгүй бол «Сайт»
  const newsList = params.get("list") === "1";
  const manageParam = params.get("manage");
  // «Сайт»-д нээх хуудас (мэдэгдлээс, жишээ нь «Дурсамж»: /app?tab=news&page=/ahmad)
  const sitePage = params.get("page");
  const manage: ManageView | null = MANAGE_VIEWS.find((view) => view === manageParam) ?? null;
  const inbox = params.get("inbox") === "1";
  const activityParam = params.get("activity");
  const activity = activityParam === "1" || activityParam === "removed" ? activityParam : null;
  const bus = params.get("bus");
  const route = params.get("route");
  // Улирал нь биш, эсвэл админ хаасан бол тоглоом нээгдэхгүй — «Нүүр» харагдана
  const game = useSnowGame();
  const snow = game && params.get("snow");
  const story = historyId(params.get("bayar"));
  const privacy = params.get("privacy") === "1";
  const tab: Tab =
    chatWith || params.get("tab") === "chat"
      ? "chat"
      : newsId || write || params.get("tab") === "news"
        ? "news"
        : params.get("tab") === "phones"
          ? "phones"
          : params.get("tab") === "training"
            ? "training"
            : bus || route || params.get("tab") === "bus"
              ? "bus"
              : "home";
  const approved = info?.device?.status === "approved";
  const computer = (info?.device?.kind ?? info?.kind) === "computer";
  // Апп нээх бүрд (энэ хуудас ачаалагдах, апп далд орж буцах бүрд) утасны түгжээгээр баталгаажуулна
  const [unlocked, setUnlocked] = useState(false);
  const lockState = info?.lock ?? null;
  const locked = approved && lockState !== "off" && (lockState !== "open" || !unlocked);
  const { desktop, wide } = useDesktopLayout();

  const load = useCallback(async () => {
    const res = await fetch("/api/app/device", { cache: "no-store" }).catch(() => null);
    // Сүлжээ тасарсан, сервер дахин ачаалж буй үед өмнөх төлөвөө хэвээр үлдээнэ
    if (!res?.ok) return;
    const data: DeviceInfo = await res.json();
    // Утсыг хүний нөөц хүчингүй болгосон (гээсэн г.м) эсвэл бүртгэлгүй бол утсан дээрх чатын түүхийг арилгана
    if (data.device?.status !== "approved") await clearChatHistory();
    setInfo(data);
  }, []);

  // Утсанд суусан Android аппын хувилбар (байхгүй бол null)
  const [apk, setApk] = useState<number | null>(null);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- read what the Android app passed in the URL
    setApk(rememberAndroidApp());
  }, []);

  useEffect(() => {
    // Мэдэгдлийг хүлээн авах service worker — апп нээгдэх бүрд бүртгэнэ
    navigator.serviceWorker?.register("/sw.js").catch(() => {});
    // eslint-disable-next-line react-hooks/set-state-in-effect -- initial data fetch on mount
    load();
  }, [load]);

  // Хүсэлт хүлээгдэж байх хооронд байнга шалгана — хүний нөөц зөвшөөрмөгц апп өөрөө нээгдэнэ
  usePolling(load, 10_000, info?.device?.status === "pending");
  // Түгжээтэй байхад ирсэн улаан мэдээллийн дохио
  usePolling(load, 20_000, locked);

  // Улаан дохио ирэх, давтагдах бүрд (service worker мэдэгдэнэ) дахин дуугарна — «Дуу зогсоох» дарсан байсан ч
  const [ring, setRing] = useState(0);
  useEffect(
    () =>
      onAppMessage((data) => {
        if (data?.type !== "alarm") return;
        setRing((n) => n + 1);
        load();
      }),
    [load]
  );

  // Аппын агуулга харагдаагүй (ихэвчлэн түгжээтэй — апп далд байсан) үед мэдэгдэл дарвал: тайлсны дараа тэр хэсэг
  // нээгдэнэ. Нээлттэй үед ApprovedView өөрөө нээнэ.
  const opened = approved && !locked;
  useEffect(() => {
    if (opened) return;
    return onAppMessage((data) => {
      const url = openedUrl(data);
      if (url) window.history.replaceState(null, "", url);
    });
  }, [opened]);

  // Апп далд орох бүрд (өөр апп, дэлгэц унтрах) шууд түгжинэ — сервер дээр ч. Файл сонгох, баталгаажуулах цонх
  // нээгдэхэд түгжихгүй. Чат зэрэг нь 403 авбал (түгжигдсэн) LOCK_EVENT-ээр мэдэгдэнэ.
  const lockable = approved && lockState !== "off";
  useEffect(() => {
    if (!lockable) return;
    let pickerAt = 0;
    const onClick = (e: Event) => {
      if (e.target instanceof HTMLInputElement && e.target.type === "file") pickerAt = Date.now();
    };
    const onHidden = () => {
      if (document.visibilityState !== "hidden" || inLockCeremony() || Date.now() - pickerAt < PICKER_GRACE_MS) return;
      setUnlocked(false);
      // Хүлээн авсан эсэх нь хуучирсан байж магадгүй — дахин асуутал дохио өгөхгүй
      setInfo((i) => i && { ...i, alarm: null });
      navigator.sendBeacon?.("/api/app/lock/close");
    };
    const onLocked = () => {
      setUnlocked(false);
      load();
    };
    document.addEventListener("click", onClick, true);
    document.addEventListener("visibilitychange", onHidden);
    window.addEventListener(LOCK_EVENT, onLocked);
    return () => {
      document.removeEventListener("click", onClick, true);
      document.removeEventListener("visibilitychange", onHidden);
      window.removeEventListener(LOCK_EVENT, onLocked);
    };
  }, [lockable, load]);

  // «Нууцлалын бодлого» цонх — бүртгүүлэх маягтад бичсэн зүйл ард нь хэвээр үлдэнэ; утасны «Буцах» мөн хаана
  const privacyPushed = useRef(false);
  const openPrivacy = useCallback(() => {
    privacyPushed.current = true;
    window.history.pushState(null, "", "/app?privacy=1");
  }, []);
  const closePrivacy = useCallback(() => {
    if (privacyPushed.current) {
      privacyPushed.current = false;
      window.history.back();
    } else window.history.replaceState(null, "", "/app");
  }, []);

  // Эхлээд тайлсан гэж тэмдэглэнэ — дараа нь серверийн төлөв ("open") ирэхэд түгжээний цонх дахин асуухгүй
  const onUnlocked = useCallback(async () => {
    setUnlocked(true);
    await load();
  }, [load]);

  return (
    // Компьютерийн апп (desktop:): зүүн талын цэсний (w-20) баруун талд, голдоо өргөн агуулга — утасных шиг нарийн багана биш
    <div className={approved && !locked ? "desktop:pl-20" : ""}>
    {/* Баярын өдрүүдэд (жил бүр өөрөө — lib/festive.ts) дээд талын чимэглэл. Өргөн цонхны чатад хоосон талбартаа (доор) */}
    {approved && !locked && !(wide && tab === "chat") && (
      <FestiveGarland className="relative mx-auto -mb-5 max-w-md desktop:max-w-none" />
    )}
    {/* [&>.fixed]:m-0 — space-y-ийн зай дэлгэцэд бэхэлсэн давхаргуудыг (тэнгэр, бүтэн цонх) доод захаас нь дутуу зогсоодог */}
    <div
      className={`mx-auto max-w-md px-4 py-6 space-y-6 [&>.fixed]:m-0 desktop:max-w-3xl desktop:px-8 desktop:py-8 ${
        approved && !locked ? "pb-28 desktop:pb-8" : ""
      }`}
    >
      <header className="flex items-center gap-3">
        <Image src="/logo.png" alt="" width={36} height={47} className={approved && !locked ? "desktop:hidden" : ""} />
        <div>
          <p className="text-xs text-muted-foreground">Зэвсэгт хүчний 013 дугаар анги</p>
          <h1 className="text-xl font-bold text-foreground">{approved ? TITLES[tab] : TITLES.home}</h1>
        </div>
        {/* Баярын дуу — түгжээтэй үед тоглохгүй (тайлахад үргэлжилнэ), дохио дуугарахад зогсоно. Компьютерт зүүн цэсэнд */}
        {approved && !locked && !desktop && !snow && <FestiveMusic placement="header" />}
      </header>

      <InstallHint />

      {!info ? (
        <p className="text-sm text-muted-foreground">Ачааллаж байна...</p>
      ) : locked ? (
        <>
          {info.alarm && <AlarmBanner key={`${info.alarm.id}-${ring}`} title={info.alarm.title} />}
          {computer ? (
            <PinLockScreen
              key={lockState === "setup" || lockState === "reset" ? lockState : "locked"}
              mode={lockState === "setup" || lockState === "reset" ? lockState : "locked"}
              name={[info.device?.rank, info.device?.name].filter(Boolean).join(" ")}
              onUnlocked={onUnlocked}
              onReset={load}
            />
          ) : (
            <LockScreen
              key={lockState === "setup" ? "setup" : "locked"}
              mode={lockState === "setup" ? "setup" : "locked"}
              name={[info.device?.rank, info.device?.name].filter(Boolean).join(" ")}
              onUnlocked={onUnlocked}
            />
          )}
        </>
      ) : approved ? (
        <ApprovedView
          tab={tab}
          chatWith={chatWith}
          newsId={newsId}
          write={write}
          newsList={newsList}
          manage={manage}
          inbox={inbox}
          activity={activity}
          bus={bus}
          route={route}
          game={game}
          snow={snow}
          story={story}
          privacy={privacy}
          onPrivacy={openPrivacy}
          onPrivacyClose={closePrivacy}
          sitePage={sitePage}
          ring={ring}
          apk={apk}
          deviceKey={info.key ?? null}
        />
      ) : info.device?.status === "pending" ? (
        <Card>
          <p className="font-semibold text-foreground">Хүсэлт илгээгдсэн</p>
          <p className="text-sm text-muted-foreground">
            Хүний нөөц энэ {computer ? "компьютерийг" : "утсыг"} зөвшөөрмөгц апп өөрөө нээгдэнэ.
          </p>
          <button onClick={load} className={secondary}>
            Дахин шалгах
          </button>
        </Card>
      ) : (
        <>
          {info.device && (
            <p className="text-sm text-red-400">
              {info.device.status === "revoked"
                ? `Энэ ${computer ? "компьютерийн" : "утасны"} бүртгэлийг хүний нөөц хүчингүй болгосон.`
                : `Хүний нөөц энэ ${computer ? "компьютерийн" : "утасны"} хүсэлтийг татгалзсан.`}
            </p>
          )}
          {info.signedIn ? (
            <RequestForm
              direct={info.direct}
              computer={computer}
              profile={info.profile ?? null}
              selfApprove={info.selfApprove === true}
              onPrivacy={openPrivacy}
              onSent={load}
            />
          ) : (
            <SignInPrompt computer={computer} />
          )}
          {privacy && <PrivacyScreen onBack={closePrivacy} rail={false} />}
        </>
      )}
    </div>
    </div>
  );
}

function Card({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <section className={`rounded-xl border border-border bg-card p-4 space-y-3 ${className}`}>{children}</section>;
}

function SignInPrompt({ computer }: { computer: boolean }) {
  return (
    <Card>
      <p className="text-sm text-muted-foreground">
        {computer
          ? "Чат, зарлан мэдээллийг компьютер дээрээ авахын тулд и-мэйлээрээ нэвтэрч, энэ компьютерээ бүртгүүлнэ. "
          : "Зарлан мэдээллийг авахын тулд и-мэйлээрээ нэвтэрч, энэ утсаа бүртгүүлнэ. "}
        Хүний нөөц зөвшөөрсний дараа ашиглана.
      </p>
      {computer && <DesktopBrowserSignIn />}
      <Link href="/sign-in?redirect_url=/app" className={`${button} flex items-center justify-center`}>
        Нэвтрэх
      </Link>
      <Link href="/sign-up?redirect_url=/app" className={secondary}>
        Шинээр бүртгүүлэх
      </Link>
    </Card>
  );
}

/** Цол, нэр, утасны дугаар (заавал) — бүртгэл үүсгэх, засах маягтад. Албан тушаалыг асуухгүй (бүлгээр нь ялгана). */
function ProfileFields({ person }: { person?: Partial<Person> }) {
  return (
    <>
      <RankSelect defaultValue={person?.rank ?? ""} />
      <Input name="name" placeholder="Овог, нэр" required maxLength={120} defaultValue={person?.name} />
      <Input
        name="phone"
        type="tel"
        inputMode="numeric"
        placeholder="Утасны дугаар (8 оронтой)"
        required
        maxLength={16}
        defaultValue={person?.phone}
      />
    </>
  );
}

function RequestForm({
  direct,
  computer,
  profile,
  selfApprove,
  onPrivacy,
  onSent,
}: {
  direct: boolean;
  computer: boolean;
  profile: Profile | null;
  selfApprove: boolean;
  onPrivacy: () => void;
  onSent: () => void;
}) {
  const install = useInstall();
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);
  const [inBrowser, setInBrowser] = useState(false);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSending(true);
    setError("");
    // Хүний нөөцөд бүртгэлтэй бол зөвхөн зөвшөөрөл (consent) — сервер бүртгэлийнх нь мэдээллийг авна
    const res = await fetch("/api/app/device", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(Object.fromEntries(new FormData(e.currentTarget))),
    });
    setSending(false);
    if (!res.ok) {
      setError((await res.json().catch(() => null))?.error ?? "Алдаа гарлаа");
      return;
    }
    onSent();
  }

  // iPhone-д суулгасан апп хөтчөөс тусдаа санах ойтой — хөтөч дээр үүсгэсэн бүртгэл апп руу шилжихгүй
  if (direct && install.ios && !install.standalone && !inBrowser) {
    return (
      <Card>
        <p className="font-semibold text-foreground">Таныг урьсан байна</p>
        <p className="text-sm text-muted-foreground">
          Дээрх зааврын дагуу аппаа нүүр дэлгэцэндээ суулгаад, суулгасан аппаас нэвтэрч бүртгэлээ үүсгэнэ үү.
        </p>
        <button onClick={() => setInBrowser(true)} className="text-xs text-primary hover:underline">
          Суулгахгүйгээр энд үргэлжлүүлэх
        </button>
      </Card>
    );
  }

  return (
    <Card>
      <p className="font-semibold text-foreground">
        {direct ? "Бүртгэл үүсгэх" : computer ? "Компьютерээ бүртгүүлэх" : "Утсаа бүртгүүлэх"}
      </p>
      <p className="text-sm text-muted-foreground">
        {direct
          ? "Таныг урьсан тул бүртгэл тань шууд идэвхжинэ. "
          : selfApprove
            ? "Та хүний нөөцийн эрхтэй тул энэ компьютер шууд идэвхжинэ. "
            : "Хүний нөөц зөвшөөрсний дараа ашиглана. "}
        Нэг хүн нэг утас, нэг компьютерээр ашиглана — солих, гээх үед хүний нөөцөөс дахин зөвшөөрөл авна.
      </p>
      <form onSubmit={submit} className="space-y-3">
        {profile ? (
          <p className="rounded-md border border-border px-3 py-2 text-sm text-foreground">
            {[profile.rank, profile.name].filter(Boolean).join(" ")}
            {profile.phone && <span className="text-muted-foreground"> · {profile.phone}</span>}
          </p>
        ) : (
          <ProfileFields />
        )}
        <div className="space-y-3 rounded-md border border-border p-3">
          <p className="text-xs leading-relaxed text-muted-foreground">
            Цол, нэр, утасны дугаар, и-мэйл, энэ {computer ? "компьютерийн" : "утасны"} мэдээллийг тань анги хадгалж, зарлан
            мэдээлэл, манааны хуваарь, утасны жагсаалт, чатад ашиглана. Нэр, дугаарыг тань аппад бүртгэлтэй алба хаагчид
            харна.{" "}
            <button type="button" onClick={onPrivacy} className="text-primary underline">
              Нууцлалын бодлого унших
            </button>
          </p>
          <ConsentCheck>Нууцлалын бодлоготой танилцаж, мэдээллээ ингэж ашиглахыг зөвшөөрч байна.</ConsentCheck>
        </div>
        {error && <p className="text-sm text-red-400">{error}</p>}
        <button type="submit" disabled={sending} className={button}>
          {sending ? "Илгээж байна..." : direct ? "Бүртгэл үүсгэх" : selfApprove ? "Идэвхжүүлэх" : "Хүсэлт илгээх"}
        </button>
      </form>
    </Card>
  );
}

/** Утсан дээр авсан зургийг ≈400px болгож жижгэрүүлнэ — серверт жижиг файл очно */
async function shrinkImage(file: File, max = 400): Promise<Blob> {
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  const scale = Math.min(1, max / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("Зургийг уншиж чадсангүй"))), "image/jpeg", 0.85)
  );
}

/** Миний бүртгэл: зураг, цол, нэр, утас — засаж болно (хүний нөөц ч засна) */
function ProfileCard({ person, onChange }: { person: Person; onChange: () => void }) {
  const [editing, setEditing] = useState(!person.phone);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function save(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const res = await fetch("/api/app/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(Object.fromEntries(new FormData(e.currentTarget))),
    });
    setBusy(false);
    if (!res.ok) {
      setError((await res.json().catch(() => null))?.error ?? "Алдаа гарлаа");
      return;
    }
    setEditing(false);
    onChange();
  }

  async function changePhoto(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/app/profile/photo", {
        method: "POST",
        headers: { "Content-Type": "image/jpeg" },
        body: await shrinkImage(file),
      });
      if (!res.ok) throw new Error((await res.json().catch(() => null))?.error ?? "Алдаа гарлаа");
      onChange();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Алдаа гарлаа");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card>
      <div className="flex items-center gap-4">
        <label className="relative cursor-pointer" title="Зураг солих">
          <Avatar person={person} />
          <span className="absolute -bottom-1 -right-1 rounded-full bg-primary text-primary-foreground text-[10px] px-1.5 py-0.5">
            {busy ? "…" : "Зураг"}
          </span>
          <input type="file" accept="image/*" className="hidden" onChange={changePhoto} disabled={busy} />
        </label>
        <div className="min-w-0">
          <p className="font-bold text-foreground">{[person.rank, person.name].filter(Boolean).join(" ")}</p>
          {person.position && <p className="text-sm text-muted-foreground">{person.position}</p>}
          <p className="text-sm text-muted-foreground">{person.phone ? formatPhone(person.phone) : "Утасны дугаар алга"}</p>
        </div>
      </div>
      {editing ? (
        <form onSubmit={save} className="space-y-3">
          {!person.phone && <p className="text-sm text-yellow-400">Утасны дугаараа заавал оруулна уу.</p>}
          <ProfileFields person={person} />
          {error && <p className="text-sm text-red-400">{error}</p>}
          <div className="flex gap-2">
            <button type="submit" disabled={busy} className={button}>
              Хадгалах
            </button>
            {person.phone && (
              <button type="button" onClick={() => setEditing(false)} className={secondary}>
                Болих
              </button>
            )}
          </div>
        </form>
      ) : (
        <>
          {error && <p className="text-sm text-red-400">{error}</p>}
          <button onClick={() => setEditing(true)} className={secondary}>
            Бүртгэлээ засах
          </button>
        </>
      )}
    </Card>
  );
}

type Invites = {
  pending: { id: string; email: string; createdAt: number }[];
  joined: (Pick<Person, "rank" | "name" | "position" | "phone" | "photo"> & { _id: string })[];
};

/** Хүний нөөцөөс «Бүртгэх эрх» авсан дарга доод хүмүүсээ и-мэйлээр урина */
function RegistrarSection() {
  const [data, setData] = useState<Invites | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [sending, setSending] = useState(false);

  const load = useCallback(async () => {
    const res = await fetch("/api/app/invitations", { cache: "no-store" });
    if (res.ok) setData(await res.json());
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- initial data fetch on mount
    load();
  }, [load]);

  async function invite(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const email = String(new FormData(form).get("email") ?? "");
    setSending(true);
    setError("");
    setNotice("");
    const res = await fetch("/api/app/invitations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
    });
    setSending(false);
    if (!res.ok) {
      setError((await res.json().catch(() => null))?.error ?? "Алдаа гарлаа");
      return;
    }
    form.reset();
    setNotice(`${email} руу урилга илгээлээ. Тэр хүн и-мэйл дэх холбоосоор орж бүртгэлээ шууд үүсгэнэ.`);
    load();
  }

  async function cancel(id: string, email: string) {
    if (!confirm(`${email}-ийн урилгыг цуцлах уу?`)) return;
    await fetch(`/api/app/invitations/${id}`, { method: "DELETE" });
    load();
  }

  return (
    <section className="space-y-3">
      <h2 className="font-bold text-foreground">Хүн бүртгэх</h2>
      <Card>
        <p className="text-sm text-muted-foreground">
          Доод хүмүүсээ и-мэйлээр нь урина. Урилгаар орж ирсэн хүн хүний нөөцийн зөвшөөрөл хүлээлгүй бүртгэлээ
          үүсгэнэ.
        </p>
        <form onSubmit={invite} className="flex gap-2">
          <Input name="email" type="email" required placeholder="name@example.com" />
          <button type="submit" disabled={sending} className="px-4 h-10 shrink-0 rounded-md bg-primary text-primary-foreground text-sm font-semibold disabled:opacity-50">
            Урих
          </button>
        </form>
        {error && <p className="text-sm text-red-400">{error}</p>}
        {notice && <p className="text-sm text-primary">{notice}</p>}
      </Card>
      {data && data.pending.length > 0 && (
        <ul className="rounded-xl border border-border divide-y divide-border text-sm">
          {data.pending.map((inv) => (
            <li key={inv.id} className="px-4 py-2.5 flex items-center justify-between gap-3">
              <span className="min-w-0 truncate text-foreground">{inv.email}</span>
              <span className="flex items-center gap-2 shrink-0">
                <span className="text-xs text-yellow-400">Хүлээгдэж байна</span>
                <button onClick={() => cancel(inv.id, inv.email)} className="text-xs text-red-400">
                  Цуцлах
                </button>
              </span>
            </li>
          ))}
        </ul>
      )}
      {data && data.joined.length > 0 && (
        <ul className="rounded-xl border border-border divide-y divide-border text-sm">
          {data.joined.map((p) => (
            <li key={p._id} className="px-4 py-2.5 flex items-center gap-3">
              <Avatar person={p} size={36} />
              <span className="min-w-0">
                <span className="block text-foreground">{[p.rank, p.name].filter(Boolean).join(" ")}</span>
                <span className="block text-xs text-muted-foreground">
                  {[p.position, formatPhone(p.phone)].filter(Boolean).join(" · ")}
                </span>
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

type AppBadge = Navigator & { setAppBadge?: (count?: number) => Promise<void>; clearAppBadge?: () => Promise<void> };

const NEWS_SEEN_KEY = "zkh013-news-seen";
const TRAINING_SEEN_KEY = "zkh013-training-seen";

/**
 * Шинэ зүйлийн улаан цэг (доод цэс): энэ утсан дээр хамгийн сүүлд үзсэн огноо (localStorage). Тухайн хэсгийг нээхэд
 * хамгийн шинэ нь үзэгдсэн гэж тэмдэглэнэ. Анх удаа (тэмдэглэлгүй) бол байгаа бүхэн шинэ.
 */
function useNewMark(key: string, latest: string | null, open: boolean) {
  const [seen, setSeen] = useState<string | null>(null);
  useEffect(() => {
    try {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- read the per-phone "seen" marker once
      setSeen(localStorage.getItem(key) ?? "");
    } catch {
      setSeen("");
    }
  }, [key]);
  useEffect(() => {
    if (!open || !latest || seen === null || latest === seen) return;
    try {
      localStorage.setItem(key, latest);
    } catch {}
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the section is open, so the newest item is seen
    setSeen(latest);
  }, [key, open, latest, seen]);
  return seen !== null && latest !== null && latest > seen;
}

/**
 * Чатын шифрлэлт: апп нээгдмэгц энэ төхөөрөмжийн түлхүүрийг үүсгэж (анх удаа) серверт бүртгэнэ, дараа нь минут
 * тутам түлхүүргүй байсан төхөөрөмжүүдэд (аппаа сая нээсэн) миний уншиж чаддаг зурвасын түлхүүрийг дахин боож өгнө.
 */
function useChatKeys(deviceKey: { userId: string; id: string | null } | null) {
  const owner = deviceKey?.userId ?? null;
  const keyId = deviceKey?.id ?? null;
  useEffect(() => {
    if (!owner) return;
    let stopped = false;
    const tick = () => {
      if (!stopped && document.visibilityState === "visible") rewrapPending(owner).catch(() => {});
    };
    ensureDeviceKey(owner, keyId).then(tick, () => {});
    const timer = window.setInterval(tick, 60_000);
    return () => {
      stopped = true;
      window.clearInterval(timer);
    };
  }, [owner, keyId]);
}

/**
 * Компьютерийн апп: мэдэгдэл үндсэн процессоор (desktop/main.js) ирдэг тул шифрлэгдсэн чатын товчийг энэ хуудсаар
 * (энэ төхөөрөмжийн түлхүүрээр) тайлуулна — апп түгжээтэй үед ч (утасны мэдэгдлийн адил).
 */
function useDesktopSecrets(owner: string | null) {
  useEffect(() => {
    const w = window as typeof window & { zkhDesktop?: unknown; zkhOpenSecret?: (secret: unknown) => Promise<string | null> };
    if (!owner || !w.zkhDesktop) return;
    const open = async (secret: unknown) => {
      const s = secret as (SealedPreview & { u?: string }) | null;
      if (!s || s.u !== owner) return null;
      return openPreview(owner, s).catch(() => null);
    };
    w.zkhOpenSecret = open;
    return () => {
      if (w.zkhOpenSecret === open) delete w.zkhOpenSecret;
    };
  }, [owner]);
}

function ApprovedView({
  tab,
  chatWith,
  newsId,
  write,
  newsList,
  manage,
  inbox,
  activity,
  bus,
  route,
  game,
  snow,
  story,
  privacy,
  onPrivacy,
  onPrivacyClose,
  sitePage,
  ring,
  apk,
  deviceKey,
}: {
  tab: Tab;
  chatWith: string | null;
  newsId: string | null;
  write: string | null;
  newsList: boolean;
  manage: ManageView | null;
  inbox: boolean;
  activity: "1" | "removed" | null;
  // Газрын зураг дээр харж буй чиглэлгүй автобус, чиглэл
  bus: string | null;
  route: string | null;
  // «Цасны тулаан» нээлттэй бол шинэ жил хүртэлх хоног; snow — тоглоом дэлгэц дээр байна («1» эсвэл урилгын код)
  game: Festive | null;
  snow: string | null;
  // Нээлттэй буй баярын түүх
  story: HistoryId | null;
  // «Нууцлалын бодлого» нээлттэй
  privacy: boolean;
  onPrivacy: () => void;
  onPrivacyClose: () => void;
  sitePage: string | null;
  // Улаан дохио ирэх бүрд нэмэгдэнэ
  ring: number;
  // Android аппын хувилбар
  apk: number | null;
  deviceKey: { userId: string; id: string | null } | null;
}) {
  useChatKeys(deviceKey);
  const [feed, setFeed] = useState<Feed | null>(null);
  const [unread, setUnread] = useState(0);
  // Утасны хүсэлтийн тоо (хүний нөөц, админ) — нүүр хуудасны карт шинэчлэх бүрд
  const [requests, setRequests] = useState<number | null>(null);
  // Мэдээ бичсэн, хянасны дараа жагсаалтыг шинэчилнэ
  const [newsVersion, setNewsVersion] = useState(0);
  const [newsNotice, setNewsNotice] = useState("");
  // Чатыг апп дотроос нээсэн бол «Буцах» нь өмнөх хуудас руу (history.back) — мэдэгдлээр шууд нээсэн бол жагсаалт руу
  const pushed = useRef(false);
  // Компьютерийн апп: зүүн цэс үргэлж харагдана; өргөн цонхонд чатын жагсаалт, яриа зэрэгцэнэ
  const { desktop, wide } = useDesktopLayout();
  // Тоглоом, түүх бүтэн дэлгэцийг эзэлсэн үед доорх тэнгэр, картын зураг хөдлөхгүй (батерей)
  const festiveOpen = Boolean(snow || story);

  const load = useCallback(async () => {
    const res = await fetch("/api/app/feed", { cache: "no-store" });
    if (res.ok) setFeed(await res.json());
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- initial data fetch on mount, and on every red alarm
    load();
  }, [load, ring]);
  // Апп руу буцаж ороход (мэдэгдэл дарсны дараа г.м) болон минут тутам шинэчилнэ — товлосон мэдээлэл эхлэх цагтаа
  // гарч ирж, хугацаа нь дууссан нь алга болно
  usePolling(load, 60_000);

  // Хүний нөөц хэний утас дуугүй үед ч дуугарахыг мэднэ
  useEffect(() => {
    if (!apk) return;
    fetch("/api/app/android", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ version: apk }),
    }).catch(() => {});
  }, [apk]);

  // Нүүр хуудсанд байхад уншаагүй зурвасын тоо (мөн «Идэвхтэй» төлөвийг сэргээнэ); чатын жагсаалт өөрөө шинэчилнэ
  const loadUnread = useCallback(async () => {
    const res = await fetch("/api/app/chat?summary=1", { cache: "no-store" }).catch(() => null);
    if (res?.ok) setUnread((await res.json()).unreadTotal);
  }, []);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- refresh the unread count when returning home
    if (tab === "home") loadUnread();
  }, [tab, loadUnread]);
  usePolling(loadUnread, POLL_MS.home, tab === "home");

  // Аппын дүрс дээр уншаагүй зурвасын тоо
  useEffect(() => {
    const nav = navigator as AppBadge;
    if (unread > 0) nav.setAppBadge?.(unread).catch(() => {});
    else nav.clearAppBadge?.().catch(() => {});
  }, [unread]);

  useEffect(() => {
    // Апп хаагдах/далд ороход «Идэвхтэй» төлөвийг шууд унтраана
    const away = () => navigator.sendBeacon?.("/api/app/presence");
    const onHidden = () => document.visibilityState === "hidden" && away();
    document.addEventListener("visibilitychange", onHidden);
    window.addEventListener("pagehide", away);
    // Мэдэгдэл дарахад тухайн хэсгийг нээнэ; аль хэдийн нээлттэй бол «Буцах» давхардахгүй
    const stop = onAppMessage((data) => {
      const url = openedUrl(data);
      if (!url || url === window.location.pathname + window.location.search) return;
      // Нээлттэй «Үйлдлийн бүртгэл»-ийг шүүлттэй нь солиход «Буцах» нэг л удаа
      const switched = /[?&]activity=/.test(url) && /[?&]activity=/.test(window.location.search);
      if (!switched && /[?&](chat|news|inbox|activity)=/.test(url)) {
        pushed.current = true;
        window.history.pushState(null, "", url);
      } else window.history.replaceState(null, "", url);
    });
    return () => {
      document.removeEventListener("visibilitychange", onHidden);
      window.removeEventListener("pagehide", away);
      stop();
    };
  }, []);

  const openChat = useCallback(
    (userId: string) => {
      const url = `/app?chat=${encodeURIComponent(userId)}`;
      // Зэрэгцсэн үед нэг чатаас нөгөө рүү шилжихэд түүх өсгөхгүй — «Буцах» жагсаалт руу биш, өмнөх хэсэг рүү
      if (wide && chatWith) {
        window.history.replaceState(null, "", url);
        return;
      }
      pushed.current = true;
      window.history.pushState(null, "", url);
    },
    [wide, chatWith]
  );
  const closeChat = useCallback(() => {
    if (pushed.current) {
      pushed.current = false;
      window.history.back();
    } else window.history.replaceState(null, "", "/app?tab=chat");
  }, []);
  // Бүтэн дэлгэцийн хэсэг нээлттэй (чат, мэдээ, хүний нөөцийн хэрэгсэл, ирсэн зурвас, үйлдлийн бүртгэл — feed.requests,
  // feed.messages, feed.activity нь зөвхөн эрхтэй хүнд ирдэг)
  const inboxShown = inbox && feed?.messages !== undefined;
  const activityShown = activity !== null && feed?.activity !== undefined;
  const overlay = Boolean(
    chatWith || newsId || write || bus || route || snow || story || privacy || inboxShown || activityShown || (feed?.requests !== undefined && manage)
  );
  const switchTab = (next: Tab) => {
    // Компьютерийн аппад цэс чат, мэдээ г.м нээлттэй үед ч харагдана — тэднийг хааж шилжинэ (буцах түүх хэрэггүй)
    if (overlay) {
      pushed.current = false;
      window.history.replaceState(null, "", next === "home" ? "/app" : `/app?tab=${next}`);
      return;
    }
    // «Мэдээ удирдах»-аас «Сайт» руу буцна
    if (next !== tab || (next === "news" && newsList)) {
      window.history.replaceState(null, "", next === "home" ? "/app" : `/app?tab=${next}`);
    }
  };

  // Мэдээ: дэлгэрэнгүй, бичих цонх — чат шиг «Буцах» нь өмнөх хуудас руу
  const openNews = useCallback((id: string) => {
    pushed.current = true;
    window.history.pushState(null, "", `/app?news=${encodeURIComponent(id)}`);
  }, []);
  const openWrite = useCallback((id: string | null) => {
    pushed.current = true;
    window.history.pushState(null, "", `/app?write=${id ? encodeURIComponent(id) : "new"}`);
  }, []);
  // Мэдээ хянагч, нийтлэгч — мэдээ хаахад «Мэдээ удирдах» жагсаалт руу, бусад нь «Сайт» руу
  const newsRole = isNewsRole(feed?.news?.role ?? null);
  const closeNews = useCallback(() => {
    if (pushed.current) {
      pushed.current = false;
      window.history.back();
    } else window.history.replaceState(null, "", newsRole ? "/app?tab=news&list=1" : "/app?tab=news");
  }, [newsRole]);
  const openNewsList = useCallback(() => {
    pushed.current = true;
    window.history.pushState(null, "", "/app?tab=news&list=1");
  }, []);
  const newsChanged = useCallback(
    (message: string) => {
      setNewsNotice(message);
      setNewsVersion((v) => v + 1);
      load();
      // Хянасан, бичсэний дараа жагсаалт руу буцна
      pushed.current = false;
      window.history.replaceState(null, "", "/app?tab=news&list=1");
    },
    [load]
  );

  const newsBadge = {
    count: feed?.news?.pending ?? 0,
    dot: useNewMark(NEWS_SEEN_KEY, feed?.news?.latestAt ?? null, tab === "news"),
  };
  const newTraining = useNewMark(TRAINING_SEEN_KEY, feed?.training?.latestAt ?? null, tab === "training");
  // Мэдэгдлийн төлөв — дээд талын сануулга, нүүрний тэмдэг хоёулаа үүнийг ашиглана
  const push = usePush(feed ? feed.pushEnabled : null, load);
  // «Сайт»: анх нээхэд л ачаална, дараа нь бусад хэсэгт шилжихэд нуугдаж үлдэнэ (уншиж байсан хуудас хэвээр)
  const siteShown = tab === "news" && !newsList && !newsId && !write;
  const [siteOpened, setSiteOpened] = useState(siteShown);
  if (siteShown && !siteOpened) setSiteOpened(true);

  // Хүний нөөцийн хэрэгсэл (манаа томилох, зарлан мэдээлэх), ирсэн зурвас — буцахад нүүр хуудсыг шинэчилнэ
  const openManage = useCallback((view: ManageView) => {
    pushed.current = true;
    window.history.pushState(null, "", `/app?manage=${view}`);
  }, []);
  const openInbox = useCallback(() => {
    pushed.current = true;
    window.history.pushState(null, "", "/app?inbox=1");
  }, []);
  const openActivity = useCallback(() => {
    pushed.current = true;
    window.history.pushState(null, "", "/app?activity=1");
  }, []);
  const setInboxUnread = useCallback((messages: number) => setFeed((f) => f && { ...f, messages }), []);
  const closeManage = useCallback(() => {
    load();
    if (pushed.current) {
      pushed.current = false;
      window.history.back();
    } else window.history.replaceState(null, "", "/app");
  }, [load]);
  // Зөвхөн хүний нөөц, админд (feed.requests нь тэдэнд л ирдэг)
  const isHr = feed?.requests !== undefined;

  // «Автобус»: чиглэл, чиглэлгүй автобусны газрын зураг — «Буцах» нь өмнөх хуудас руу (мэдэгдэл, холбоосоор шууд
  // нээсэн бол «Автобус» таб руу); өөр автобус сонгоход түүх өсгөхгүй
  const openRoute = useCallback((id: string) => {
    pushed.current = true;
    window.history.pushState(null, "", `/app?route=${encodeURIComponent(id)}`);
  }, []);
  const openBus = useCallback((id: string) => {
    pushed.current = true;
    window.history.pushState(null, "", `/app?bus=${encodeURIComponent(id)}`);
  }, []);
  const selectBus = useCallback((id: string) => {
    window.history.replaceState(null, "", `/app?bus=${encodeURIComponent(id)}`);
  }, []);
  const closeBus = useCallback(() => {
    if (pushed.current) {
      pushed.current = false;
      window.history.back();
    } else window.history.replaceState(null, "", "/app?tab=bus");
  }, []);

  // «Цасны тулаан»: шинэ жил хүртэлх хоногийг дарахад — «Нүүр», чатын мэндчилгээ, «Сайт»-ын нүүр (iframe-ээс мэдээ ирнэ)
  const openSnow = useCallback(() => {
    pushed.current = true;
    window.history.pushState(null, "", "/app?snow=1");
  }, []);
  // Баярын картыг дарахад түүх нь; түүх дотроос өөр баярынх руу шилжихэд «Буцах» нэг л удаа
  const openStory = useCallback((id: HistoryId) => {
    const url = `/app?bayar=${id}`;
    if (new URLSearchParams(window.location.search).has("bayar")) return window.history.replaceState(null, "", url);
    pushed.current = true;
    window.history.pushState(null, "", url);
  }, []);
  // Тоглоом, түүхийг хаах
  const closeFestive = useCallback(() => {
    if (pushed.current) {
      pushed.current = false;
      window.history.back();
    } else window.history.replaceState(null, "", "/app");
  }, []);
  // Урилгын кодыг уншсан: апп түгжигдээд тайлагдахад дахин орохгүй, байсан тоглолт нь үргэлжилнэ
  const clearInvite = useCallback(() => window.history.replaceState(null, "", "/app?snow=1"), []);
  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      if (e.origin === window.location.origin && e.data === OPEN_SNOW) openSnow();
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [openSnow]);

  /** 404 — мэдээллийг устгасан эсвэл хугацаа нь дууссан: дохио мөн зогсоно */
  async function ack(id: string) {
    const res = await fetch(`/api/app/alerts/${id}/ack`, { method: "POST" }).catch(() => null);
    const done = Boolean(res && (res.ok || res.status === 404));
    if (done) {
      setFeed((f) => f && { ...f, alerts: f.alerts.map((a) => (a.id === id ? { ...a, acked: true } : a)) });
      // Хүлээн авсан мэдээллийн мэдэгдэл утасны дэлгэц дээр үлдэхгүй
      closeNotifications(`alert-${id}`);
    }
    load();
    return done;
  }
  const alarm = feed?.alerts.find((a) => a.rings && !a.acked);

  function agreed() {
    setFeed((f) => f && { ...f, consent: true });
    onPrivacyClose();
  }

  return (
    <>
      {alarm && <AlarmScreen key={`${alarm.id}-${ring}`} alert={alarm} onAck={ack} />}
      {!festiveOpen && <FestiveSky fireworks={tab === "home"} />}
      {/* Мэдэгдэл асаагаагүй бол бүх хэсэгт байнга */}
      {feed && <PushBanner push={push} />}
      <div className={tab === "home" ? "space-y-6" : "hidden"}>
        {feed ? (
          <HomeView
            feed={feed}
            push={push}
            apk={apk}
            onChange={load}
            onAck={ack}
            onRequests={setRequests}
            onManage={openManage}
            onInbox={openInbox}
            onActivity={openActivity}
            onPrivacy={onPrivacy}
            festive={{ onPlay: openSnow, onHistory: openStory, covered: festiveOpen }}
          />
        ) : (
          <p className="text-sm text-muted-foreground">Ачааллаж байна...</p>
        )}
      </div>
      {tab === "news" && newsList && (
        <NewsList version={newsVersion} notice={newsNotice} onOpen={openNews} onWrite={() => openWrite(null)} />
      )}
      {siteOpened && (
        <SiteFrame
          shown={siteShown}
          page={sitePage}
          manage={newsRole}
          pending={feed?.news?.pending ?? 0}
          onManage={openNewsList}
        />
      )}
      {newsId && <NewsDetail key={newsId} id={newsId} onBack={closeNews} onEdit={openWrite} onChanged={newsChanged} />}
      {write && <NewsWrite key={write} id={write === "new" ? null : write} onBack={closeNews} onDone={newsChanged} />}
      {tab === "chat" && (!chatWith || wide) && (
        // Өргөн цонхонд жагсаалт зүүн талд (w-80) үлдэж, яриа баруун талд нээгдэнэ
        <div className="desktop-wide:fixed desktop-wide:inset-y-0 desktop-wide:left-20 desktop-wide:m-0 desktop-wide:z-30 desktop-wide:w-80 desktop-wide:overflow-y-auto desktop-wide:border-r desktop-wide:border-border desktop-wide:bg-background desktop-wide:px-3 desktop-wide:py-6">
          <ChatList onOpen={openChat} onUnread={setUnread} selected={chatWith} />
        </div>
      )}
      {tab === "chat" && !chatWith && wide && (
        <div className="fixed inset-y-0 left-[25rem] right-0 z-20 flex flex-col items-center justify-center gap-2 bg-background text-muted-foreground">
          <FestiveWelcome onPlay={openSnow} onHistory={openStory} covered={festiveOpen} />
          <MessageCircle className="size-10" aria-hidden />
          <p className="text-sm">Чатлах хүнээ зүүн талаас сонгоно уу</p>
        </div>
      )}
      {tab === "phones" && <Directory />}
      {tab === "training" && <TrainingList />}
      {/* Чиглэл, автобус нээлттэй үед доорх жагсаалт давхар шинэчлэгдэхгүй */}
      {tab === "bus" && !bus && !route && <BusTab onRoute={openRoute} onBus={openBus} />}
      {chatWith && <Conversation key={chatWith} userId={chatWith} onBack={closeChat} />}
      {isHr && manage === "duty" && <DutyManager onBack={closeManage} />}
      {isHr && manage === "alerts" && <AlertManager onBack={closeManage} />}
      {isHr && manage === "ready" && <ReadinessManager onBack={closeManage} />}
      {inboxShown && <InboxScreen onBack={closeManage} onUnread={setInboxUnread} />}
      {activityShown && <ActivityScreen key={activity} onlyRemoved={activity === "removed"} onBack={closeManage} />}
      {route && <RouteScreen key={route} id={route} onBack={closeBus} />}
      {bus && !route && <BusScreen selected={bus} onBack={closeBus} onSelect={selectBus} />}
      {game && snow && (
        <div className="fixed inset-0 z-50 bg-[#1a2458] desktop:left-20" role="dialog" aria-label="Цасны тулаан">
          <SnowGame place="app" code={snow === "1" ? null : snow} onCode={clearInvite} onClose={closeFestive} title={game.title} music={!desktop} />
        </div>
      )}
      {story && (
        <Screen key={story} title="Баярын түүх" onBack={closeFestive}>
          <HolidayStory id={story} place="app" onOpen={openStory} />
        </Screen>
      )}
      {privacy && <PrivacyScreen onBack={onPrivacyClose} onAgreed={feed?.consent === false ? agreed : undefined} />}
      {(desktop || !overlay) && <BottomNav
          tab={tab}
          unread={unread}
          news={newsBadge}
          training={newTraining}
          requests={requests ?? feed?.requests ?? 0}
          messages={feed?.messages ?? 0}
          canAdmin={feed?.news?.role != null}
          desktop={desktop}
          onTab={switchTab}
        />}
    </>
  );
}

const badgeClass =
  "absolute -right-3 -top-1.5 h-4 min-w-4 rounded-full bg-red-500 px-1 text-center text-[10px] font-bold leading-4 text-white";

/**
 * Доод цэс: Нүүр (утасны хүсэлт, сайтаар ирсэн уншаагүй зурвасын тоо) / Сайт (хянах мэдээний тоо, шинэ мэдээ) /
 * Сургалт (шинэ материал) / Чат (уншаагүй зурвасын тоо) / Утас / Автобус (үргэлж; GPS байршил ирэх хүртэл «Тун удахгүй»)
 */
function BottomNav({
  tab,
  unread,
  news,
  training,
  requests,
  messages,
  canAdmin,
  desktop,
  onTab,
}: {
  tab: Tab;
  unread: number;
  news: { count: number; dot: boolean };
  // Шинэ сургалтын материал нэмэгдсэн
  training: boolean;
  requests: number;
  messages: number;
  // Эрхтэй (админ, хүний нөөц, хянагч, нийтлэгч) — компьютерийн апп дээр вэбийн бүрэн удирдлагын самбар руу холбоос
  canAdmin: boolean;
  desktop: boolean;
  onTab: (tab: Tab) => void;
}) {
  const waiting = requests + messages;
  const waitingLabel = [requests > 0 && `${requests} утасны хүсэлт`, messages > 0 && `сайтаас ирсэн ${messages} зурвас`]
    .filter(Boolean)
    .join(", ");
  const item = (t: Tab) =>
    `flex flex-1 flex-col items-center justify-center gap-0.5 py-2 text-[11px] font-semibold desktop:mx-2 desktop:h-16 desktop:flex-none desktop:rounded-lg desktop:hover:bg-muted ${
      tab === t ? "text-primary desktop:bg-primary/10 desktop:hover:bg-primary/10" : "text-muted-foreground desktop:hover:text-foreground"
    }`;
  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background/95 backdrop-blur desktop:inset-x-auto desktop:left-0 desktop:top-0 desktop:w-20 desktop:border-r desktop:border-t-0 desktop:bg-card"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
      aria-label="Аппын цэс"
    >
      <FestiveCap />
      {/* h-14 — «Сайт»-ын iframe яг үүний дээр хүртэл (components/app/site-frame.tsx). Компьютерт зүүн талын босоо цэс */}
      <div className="mx-auto flex h-14 max-w-md desktop:h-full desktop:max-w-none desktop:flex-col desktop:gap-1 desktop:overflow-y-auto desktop:py-4 desktop:[scrollbar-width:none]">
        <Image src="/logo.png" alt="" width={34} height={44} className="mx-auto mb-3 hidden desktop:-order-2 desktop:block" />
        <button onClick={() => onTab("home")} className={item("home")} aria-current={tab === "home" ? "page" : undefined}>
          <span className="relative">
            <House className="size-5" aria-hidden />
            {waiting > 0 && (
              <span className={badgeClass} aria-label={waitingLabel}>
                {waiting > 99 ? "99+" : waiting}
              </span>
            )}
          </span>
          Нүүр
        </button>
        <button onClick={() => onTab("news")} className={item("news")} aria-current={tab === "news" ? "page" : undefined}>
          <span className="relative">
            <Globe className="size-5" aria-hidden />
            {news.count > 0 ? (
              <span className={badgeClass} aria-label={`${news.count} хянах мэдээ`}>
                {news.count > 99 ? "99+" : news.count}
              </span>
            ) : (
              news.dot && <span className="absolute -right-1 -top-0.5 size-2 rounded-full bg-red-500" aria-label="Шинэ мэдээ" />
            )}
          </span>
          Сайт
        </button>
        <button onClick={() => onTab("training")} className={item("training")} aria-current={tab === "training" ? "page" : undefined}>
          <span className="relative">
            <GraduationCap className="size-5" aria-hidden />
            {training && <span className="absolute -right-1 -top-0.5 size-2 rounded-full bg-red-500" aria-label="Шинэ сургалтын материал" />}
          </span>
          Сургалт
        </button>
        {/* Компьютерийн апп чатлахад голлон зориулагдсан (Viber шиг) — цэсэнд хамгийн дээр */}
        <button onClick={() => onTab("chat")} className={`${item("chat")} desktop:-order-1`} aria-current={tab === "chat" ? "page" : undefined}>
          <span className="relative">
            <MessageCircle className="size-5" aria-hidden />
            {unread > 0 && (
              <span className={badgeClass} aria-label={`${unread} уншаагүй зурвас`}>
                {unread > 99 ? "99+" : unread}
              </span>
            )}
          </span>
          Чат
        </button>
        <button onClick={() => onTab("phones")} className={item("phones")} aria-current={tab === "phones" ? "page" : undefined}>
          <Phone className="size-5" aria-hidden />
          Утас
        </button>
        <button onClick={() => onTab("bus")} className={item("bus")} aria-current={tab === "bus" ? "page" : undefined}>
          <Bus className="size-5" aria-hidden />
          Автобус
        </button>
        {/* Компьютерийн апп дээр эрхтэй хэрэглэгчид вэбийн бүрэн удирдлагын самбар (/admin) эрхийнхээ дагуу нээгдэнэ.
            Утасны апп-д харагдахгүй (desktop:) — утсан дээр Нүүр дэх хялбар хэрэгслээр. Жинхэнэ навигаци тул Electron
            цонх /admin-ыг ижил цонхондоо ачаална. */}
        {canAdmin && (
          <a
            href="/admin"
            className="hidden flex-1 flex-col items-center justify-center gap-0.5 py-2 text-[11px] font-semibold text-muted-foreground desktop:mx-2 desktop:flex desktop:h-16 desktop:flex-none desktop:rounded-lg desktop:hover:bg-muted desktop:hover:text-foreground"
          >
            <Shield className="size-5" aria-hidden />
            Удирдлага
          </a>
        )}
        {desktop && <FestiveMusic placement="rail" />}
      </div>
    </nav>
  );
}

/**
 * «Нүүр»: нууцлалын бодлогыг зөвшөөрөх (өгөөгүй бол), утасны хүсэлт (хүний нөөц, админ), ирсэн зурвас (админ, хүний нөөц,
 * нийтлэгч), үйлдлийн бүртгэл (супер админ), миний бүртгэл, дараагийн манаа, мэдэгдэл, зарлан мэдээлэл, харуулын хуваарь,
 * хүн бүртгэх
 */
function HomeView({
  feed,
  push,
  apk,
  onChange,
  onAck,
  onRequests,
  onManage,
  onInbox,
  onActivity,
  onPrivacy,
  festive,
}: {
  feed: Feed;
  push: PushState;
  apk: number | null;
  onChange: () => void;
  onAck: (id: string) => Promise<boolean>;
  onRequests: (count: number) => void;
  onManage: (view: ManageView) => void;
  onInbox: () => void;
  onActivity: () => void;
  onPrivacy: () => void;
  festive: React.ComponentProps<typeof FestiveCard>;
}) {
  return (
    <>
      {feed.consent === false && <ConsentCard onOpen={onPrivacy} />}
      {/* Хүний нөөц, админд: шийдвэр хүлээж буй утасны хүсэлт — хамгийн дээр, дараа нь манаа томилох, зарлан мэдээлэх */}
      {feed.requests !== undefined && <DeviceRequests onCount={onRequests} onChange={onChange} />}
      {/* Админ, хүний нөөц, нийтлэгчид: сайтаар ирсэн зурвас */}
      {feed.messages !== undefined && <InboxCard unread={feed.messages} onOpen={onInbox} />}
      {/* Супер админд: бусад ажилтан юу хийсэн */}
      {feed.activity !== undefined && <ActivityCard today={feed.activity} onOpen={onActivity} />}
      {/* Компьютерийн апп дээр эрхтэй хэрэглэгчид утасны маягийн хялбар хэрэгсэл биш, вэбийн бүрэн удирдлагын самбарыг
          (эрхийнхээ дагуу) ашиглана. Утасны апп-д урьдын адил HrTools харагдана. */}
      {feed.news?.role != null && (
        <a
          href="/admin"
          className="hidden items-center gap-3 rounded-xl border border-border bg-card p-4 font-semibold text-foreground hover:bg-muted desktop:flex"
        >
          <Shield className="size-5 shrink-0 text-primary" aria-hidden />
          <span>
            Удирдлагын самбар
            <span className="block text-xs font-normal text-muted-foreground">Эрхийнхээ дагуу бүрэн хэсгийг энд нээнэ.</span>
          </span>
        </a>
      )}
      {feed.requests !== undefined && (
        <div className="desktop:hidden">
          <HrTools onOpen={onManage} />
        </div>
      )}

      <FestiveCard {...festive} />

      {feed.person && <ProfileCard person={feed.person} onChange={onChange} />}

      {feed.nextDuty && <NextDuty date={feed.nextDuty} />}

      <PushToggle push={push} soundTest={!apk} />
      <AndroidAppSection apk={apk} pushEnabled={feed.pushEnabled} />
      <IphoneBypassSection bypass={feed.bypass ?? null} onChange={onChange} />

      <section className="space-y-3">
        <h2 className="font-bold text-foreground">Зарлан мэдээлэл</h2>
        {feed.alerts.length === 0 && <p className="text-sm text-muted-foreground">Одоогоор мэдээлэл алга.</p>}
        {feed.alerts.map((a) => (
          <Card key={a.id} className={ALERT_LEVEL_EDGE[a.level]}>
            <div className="space-y-1">
              <AlertLevelBadge level={a.level} />
              <p className="font-bold text-foreground">{a.title}</p>
              <p className="text-xs text-muted-foreground">
                {formatDateTime(a.startsAt)}
                {a.endsAt && ` · ${formatDateTime(a.endsAt)} хүртэл`}
                {a.edited && " · засварласан"}
              </p>
            </div>
            {a.body && <p className="text-sm text-foreground whitespace-pre-line">{a.body}</p>}
            {a.acked ? (
              <p className="text-sm font-semibold text-primary">✓ Хүлээн авсан</p>
            ) : (
              <button onClick={() => onAck(a.id)} className={button}>
                Хүлээн авлаа
              </button>
            )}
          </Card>
        ))}
      </section>

      {feed.weeks.map((week, i) => (
        <DutyWeek key={week.start} title={i === 0 ? "Энэ 7 хоног" : "Дараагийн 7 хоног"} week={week} />
      ))}

      {feed.person?.canRegister && <RegistrarSection />}

      <FestivePhoto />

      <p className="text-center">
        <button onClick={onPrivacy} className="text-xs text-muted-foreground underline">
          Нууцлалын бодлого
        </button>
      </p>
    </>
  );
}

/** «Та 3 хоногийн дараа харуул хоногийн манаанд гарна» */
function NextDuty({ date }: { date: string }) {
  const today = todayUb();
  return (
    <section className="rounded-xl border border-primary/50 bg-primary/10 p-4 space-y-1">
      <p className="text-xs text-muted-foreground">{DUTY_LABEL}</p>
      {date === today ? (
        <p className="font-bold text-foreground">{DUTY_REMINDER_TEXT}</p>
      ) : (
        <p className="font-bold text-foreground">Та {relativeDay(date, today)} харуул хоногийн манаанд гарна.</p>
      )}
      <p className="text-sm text-primary">{formatDay(date)}</p>
    </section>
  );
}

/** 7 хоногийн харуул хоногийн манааны хуваарь — өөрийн өдөр, өнөөдрийг тодруулна */
function DutyWeek({ title, week }: { title: string; week: Feed["weeks"][number] }) {
  const today = todayUb();
  const empty = week.days.every((d) => d.people.length === 0);
  return (
    <section className="space-y-3">
      <h2 className="font-bold text-foreground">
        {DUTY_LABEL} — {title}
        <span className="block text-xs font-normal text-muted-foreground">{formatWeek(week.start)}</span>
      </h2>
      {empty ? (
        <p className="text-sm text-muted-foreground">Хуваарь гараагүй байна.</p>
      ) : (
        <ul className="rounded-xl border border-border divide-y divide-border">
          {week.days.map((d) => {
            const mine = d.people.some((p) => p.me);
            return (
              <li
                key={d.date}
                className={`px-4 py-2.5 flex justify-between gap-3 text-sm ${mine ? "bg-primary/10" : ""} ${d.date < today ? "opacity-50" : ""}`}
              >
                <span className={d.date === today ? "text-primary font-semibold" : "text-foreground"}>
                  {formatDay(d.date)}
                </span>
                <span className="text-right text-muted-foreground">
                  {d.people.length === 0
                    ? "—"
                    : d.people.map((p, i) => (
                        <span key={i} className={p.me ? "text-primary font-semibold" : ""}>
                          {i > 0 && ", "}
                          {p.name}
                        </span>
                      ))}
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

/** soundTest — аппын дотоод дохионы дууг турших товч (Android аппд жинхэнэ туршилтын дохио байдаг) */
type PushStatus = "checking" | "on" | "off" | "lost" | "denied" | "unsupported";

/**
 * Энэ утасны мэдэгдлийн төлөв, асаах үйлдэл. off — асаагаагүй; lost — сервер асаалттай гэж үзсэн ч утас зөвшөөрөл,
 * захиалгаа алдсан (апп-аа сольсон, тохиргоо өөрчилсөн г.м); denied — утасны тохиргоогоор хориглосон.
 * Утасны тохиргооноос зөвшөөрөөд буцаж ирэхэд (апп дахин харагдахад) дахин шалгана. Апп-д нэг л удаа (ApprovedView) —
 * дээд талын сануулга, нүүрний тэмдэг нэг төлөвтэй (сануулгаас асаахад нүүрэнд шууд «✓ асаалттай»).
 */
function usePush(enabled: boolean | null, onChange: () => void) {
  const [status, setStatus] = useState<PushStatus>("checking");
  const [working, setWorking] = useState(false);
  const [error, setError] = useState("");

  const check = useCallback(() => {
    // Компьютерийн апп — мэдэгдлийг апп өөрөө сервертэй байнгын холболтоор авч харуулна (Web Push хэрэггүй)
    if (desktopApp()) setStatus("on");
    else if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) setStatus("unsupported");
    else if (Notification.permission === "denied") setStatus("denied");
    // Серверийн төлөв (feed) ирээгүй байна
    else if (enabled === null) return;
    else if (!enabled) setStatus("off");
    else {
      navigator.serviceWorker.ready
        .then((reg) => reg.pushManager.getSubscription())
        .then((sub) => setStatus(sub && Notification.permission === "granted" ? "on" : "lost"))
        .catch(() => setStatus("on"));
    }
  }, [enabled]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- browser capability check after mount
    check();
    const onVisible = () => document.visibilityState === "visible" && check();
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [check]);

  async function enable() {
    setWorking(true);
    setError("");
    try {
      const { publicKey } = await (await fetch("/api/app/push")).json();
      if (!publicKey) throw new Error("Сервер дээр мэдэгдэл тохируулаагүй байна");
      if ((await Notification.requestPermission()) !== "granted") {
        setStatus("denied");
        return;
      }
      const reg = await navigator.serviceWorker.ready;
      const sub =
        (await reg.pushManager.getSubscription()) ??
        (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: urlBase64ToUint8Array(publicKey) }));
      const res = await fetch("/api/app/push", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(sub),
      });
      if (!res.ok) throw new Error((await res.json().catch(() => null))?.error ?? "Алдаа гарлаа");
      setStatus("on");
      onChange();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Алдаа гарлаа");
    } finally {
      setWorking(false);
    }
  }

  return { status, working, error, enable };
}

/**
 * Мэдэгдэл асаагаагүй (эсвэл унтарсан, хориглосон) бол апп-ын бүх хэсгийн дээд талд байнга харагдана — асаах хүртэл
 * хаагдахгүй. Мэдэгдэл унтраалттай утас руу push явуулж чадахгүй тул сануулга апп дотроо л гарна.
 */
type PushState = ReturnType<typeof usePush>;

function PushBanner({ push }: { push: PushState }) {
  const { status, working, error, enable } = push;
  // Дэмждэггүй хөтөч (суулгаагүй iPhone г.м) — «Эхлээд утсандаа суулгана», нүүрний карт тайлбарлана
  if (status === "checking" || status === "on" || status === "unsupported") return null;
  return (
    <section aria-label="Мэдэгдлийн сануулга" className="space-y-3 rounded-xl border-2 border-amber-400/60 bg-amber-400/10 p-4">
      <div className="flex items-start gap-3">
        <BellOff className="mt-0.5 size-5 shrink-0 text-amber-400" aria-hidden />
        <div className="space-y-1">
          <p className="font-semibold text-foreground">
            {status === "lost"
              ? "Энэ утсан дээр мэдэгдэл унтарсан байна"
              : status === "denied"
                ? "Мэдэгдлийг хориглосон байна"
                : "Мэдэгдэл унтраалттай байна"}
          </p>
          <p className="text-sm text-muted-foreground">
            {status === "denied"
              ? "Утасныхаа тохиргооноос энэ аппын мэдэгдлийг (Notifications) зөвшөөрнө үү. Тэгэхгүй бол зарлан мэдээлэл, шинэ мэдээ, хичээл ирэхэд мэдэхгүй өнгөрнө."
              : "Зарлан мэдээлэл, шинэ мэдээ, хичээл, чатын зурвас ирэхэд утас тань дуугарч мэдэгдэнэ. Мэдэгдлээ асаана уу."}
          </p>
        </div>
      </div>
      {error && <p className="text-sm text-red-400">{error}</p>}
      {status !== "denied" && (
        <button onClick={enable} disabled={working} className={button}>
          {working ? "Асааж байна..." : "Мэдэгдэл асаах"}
        </button>
      )}
    </section>
  );
}

/** Нүүр: мэдэгдэл асаалттай бол тэмдэг, дохионы туршилт; асаагаагүй бол дээд талын сануулга (PushBanner) */
function PushToggle({ push, soundTest }: { push: PushState; soundTest: boolean }) {
  const { status } = push;
  if (status === "unsupported") {
    return (
      <Card>
        <p className="text-sm text-muted-foreground">
          Энэ хөтөч мэдэгдэл хүлээж авахгүй. iPhone дээр доорх зааврын дагуу аппыг нүүр дэлгэцэндээ суулгаад, суулгасан
          аппаас нээнэ үү.
        </p>
      </Card>
    );
  }
  if (status !== "on") return null;
  return (
    <div className="space-y-2">
      <p className="text-sm font-semibold text-primary">✓ Мэдэгдэл асаалттай</p>
      {soundTest && <AlarmTest />}
    </div>
  );
}

/** Суулгаагүй бол дээд хэсэгт: суулгах товч эсвэл заавар (дэлгэрэнгүйг /download-д) */
function InstallHint() {
  const state = useInstall();
  if (!state.ready || state.standalone || state.installed || desktopApp()) return null;
  // Компьютерийн хөтөч — Windows, Ubuntu-д зориулсан апп (чат, зарлан мэдээлэл)
  if (DESKTOP_APP.released && !state.ios && !state.android) {
    return (
      <Card>
        <p className="font-semibold text-foreground">Компьютер дээрээ апп суулгана</p>
        <p className="text-sm text-muted-foreground">
          Windows, Ubuntu-д зориулсан аппыг суулгаад, тэндээсээ нэвтэрч компьютерээ бүртгүүлнэ. Чат, мэдэгдэл компьютер
          дээр тань ирнэ.
        </p>
        <Link href="/download#computer" className={`${button} flex items-center justify-center`}>
          Компьютерийн апп татах
        </Link>
      </Card>
    );
  }
  return (
    <Card>
      <p className="font-semibold text-foreground">Эхлээд утсандаа суулгана</p>
      <p className="text-sm text-muted-foreground">Суулгасан аппаас нэвтэрч, утсаа бүртгүүлнэ.</p>
      {ANDROID_APP.released && state.android && !state.inApp ? (
        <Link href="/download" className={`${button} flex items-center justify-center`}>
          Апп татах
        </Link>
      ) : (
        <>
          {state.install && !state.inApp ? (
            <button onClick={state.install} className={button}>
              Апп татах
            </button>
          ) : (
            <InstallSteps state={state} />
          )}
          <Link href="/download" className="block text-xs text-primary hover:underline">
            Дэлгэрэнгүй заавар
          </Link>
        </>
      )}
    </Card>
  );
}
