import { NextRequest, NextResponse } from "next/server";
import { auth, clerkClient } from "@clerk/nextjs/server";
import Device from "@/lib/models/Device";
import Personnel from "@/lib/models/Personnel";
import { getCurrentDevice, grantUnlock, lockStateOf } from "@/lib/device";
import {
  CHALLENGE_TTL_MS,
  PIN_ATTEMPTS,
  checkPin,
  hashPin,
  isPin,
  setupOptions,
  unlockOptions,
  verifySetup,
  verifyUnlock,
  weakPin,
} from "@/lib/app-lock";
import { personnelLabel } from "@/lib/hr";

// Апп түгжээ: утасны өөрийн түгжээгээр (хээ, царай, PIN) анх тохируулах, тайлах. Компьютерт — аппын 6 оронтой PIN.
// Түгжээтэй утас бусад аппын API-г ашиглахгүй тул энд зөвхөн хүний нөөц зөвшөөрсөн эсэхийг шалгана.

const NOT_APPROVED = { error: "Энэ утсыг хүний нөөц зөвшөөрөөгүй байна" };
const FAILED = { error: "Баталгаажуулж чадсангүй. Дахин оролдоно уу." };

type Lock = { credentialId: string; publicKey: Buffer; counter: number; transports?: string[] };

async function approvedDevice() {
  const current = await getCurrentDevice();
  return current?.device.status === "approved" ? current.device : null;
}

const storedLock = (lock: Lock): Lock => ({
  credentialId: lock.credentialId,
  publicKey: Buffer.from(lock.publicKey),
  counter: lock.counter ?? 0,
  transports: [...(lock.transports ?? [])],
});

/**
 * Энэ компьютерийн эзэн PIN устсаны (since) дараа и-мэйлээрээ шинээр нэвтэрсэн эсэх — PIN-ийг дахин тохируулахад.
 * Өмнөх нэвтрэлт хүчинтэй хэвээр байсан ч болохгүй (PIN таагч түүгээр шинэ PIN тохируулчихна).
 */
async function ownerSignedInSince(device: { userId: string; pinReset?: Date | null }) {
  const { userId, sessionId } = await auth();
  if (userId !== device.userId || !sessionId) return false;
  if (!device.pinReset) return true;
  const session = await (await clerkClient()).sessions.getSession(sessionId).catch(() => null);
  return Boolean(session && session.status === "active" && session.createdAt >= device.pinReset.getTime());
}

/** PIN олон удаа буруу — энэ компьютер дээрх и-мэйлийн нэвтрэлтийг (байвал) хаана: шинээр нэвтэрч байж PIN тохируулна */
async function endThisSession(device: { userId: string }) {
  const { userId, sessionId } = await auth();
  if (userId !== device.userId || !sessionId) return;
  await (await clerkClient()).sessions.revokeSession(sessionId).catch((err) => {
    console.warn("[app-lock] нэвтрэлтийг хааж чадсангүй:", err instanceof Error ? err.message : err);
  });
}

/**
 * GET → { mode: "setup" | "unlock", options } — шинэ нэг удаагийн challenge-тэй (өмнөхийг орлоно).
 * Компьютер: { method: "pin", mode: "setup" | "unlock" | "reset", signedIn } — reset: PIN-ийг олон удаа буруу
 * оруулсан; signedIn (түүнээс хойш шинээр нэвтэрсэн) бол шинэ PIN тохируулна, үгүй бол эхлээд и-мэйлээрээ нэвтэрнэ.
 */
export async function GET(req: NextRequest) {
  const device = await approvedDevice();
  if (!device) return NextResponse.json(NOT_APPROVED, { status: 403 });
  const state = await lockStateOf(device);
  if (state === "off") return NextResponse.json({ mode: "off" });
  if (device.kind === "computer") {
    const mode = state === "reset" ? "reset" : state === "setup" ? "setup" : "unlock";
    return NextResponse.json({ method: "pin", mode, ...(mode === "reset" ? { signedIn: await ownerSignedInSince(device) } : {}) });
  }

  let mode: "setup" | "unlock";
  let options: { challenge: string };
  if (!device.lock) {
    const person = await Personnel.findOne({ userId: device.userId }).select("rank name").lean<{ rank: string; name: string }>();
    mode = "setup";
    options = await setupOptions(req, String(device._id), person ? personnelLabel(person) : device.name);
  } else {
    mode = "unlock";
    options = await unlockOptions(req, storedLock(device.lock));
  }
  await Device.updateOne({ _id: device._id }, { $set: { lockChallenge: options.challenge, lockChallengeAt: new Date() } });
  return NextResponse.json({ mode, options });
}

/**
 * POST { response } — утасны түгжээгээр баталгаажуулсан хариу. Анх бол түлхүүрийг хадгална, дараа нь тэр
 * түлхүүрээр шалгана. Зөв бол аппын түгжээг тайлна.
 */
export async function POST(req: NextRequest) {
  const device = await approvedDevice();
  if (!device) return NextResponse.json(NOT_APPROVED, { status: 403 });
  const body = await req.json().catch(() => null);
  if (device.kind === "computer") return pinLock(device, body?.pin);
  const response = body?.response;
  if (!response || typeof response !== "object") return NextResponse.json(FAILED, { status: 400 });

  // Challenge нэг л удаа ашиглагдана — шалгахаас өмнө устгана
  const challenge: string | undefined = device.lockChallenge ?? undefined;
  const issuedAt: Date | undefined = device.lockChallengeAt ?? undefined;
  const claimed = challenge
    ? await Device.updateOne({ _id: device._id, lockChallenge: challenge }, { $unset: { lockChallenge: 1, lockChallengeAt: 1 } })
    : null;
  if (!challenge || !claimed?.modifiedCount || !issuedAt || Date.now() - issuedAt.getTime() > CHALLENGE_TTL_MS) {
    return NextResponse.json({ error: "Хугацаа дууссан. Дахин оролдоно уу." }, { status: 400 });
  }

  try {
    if (!device.lock) {
      const lock = await verifySetup(req, response, challenge);
      if (!lock) return NextResponse.json(FAILED, { status: 400 });
      // Зэрэг хоёр удаа тохируулбал эхнийх нь л үлдэнэ
      const saved = await Device.updateOne({ _id: device._id, lock: { $exists: false } }, { $set: { lock } });
      if (!saved.modifiedCount) return NextResponse.json(FAILED, { status: 409 });
    } else {
      const counter = await verifyUnlock(req, response, challenge, storedLock(device.lock));
      if (counter === null) return NextResponse.json(FAILED, { status: 400 });
      await Device.updateOne({ _id: device._id }, { $set: { "lock.counter": counter } });
    }
  } catch (err) {
    console.warn("[app-lock] баталгаажуулалт амжилтгүй:", err instanceof Error ? err.message : err);
    return NextResponse.json(FAILED, { status: 400 });
  }

  await grantUnlock(device._id);
  return NextResponse.json({ ok: true });
}

type PinDevice = NonNullable<Awaited<ReturnType<typeof approvedDevice>>>;

/**
 * Компьютерийн PIN: тохируулаагүй бол { pin }-ийг шинэ PIN болгоно; reset бол эзэн нь түүнээс хойш и-мэйлээрээ шинээр
 * нэвтэрсэн үед л шинэ PIN; тохируулсан бол шалгана. Буруу бол үлдсэн оролдлогыг хэлнэ, PIN_ATTEMPTS хүрмэгц PIN устаж
 * reset болно — энэ компьютер дээрх и-мэйлийн нэвтрэлт мөн хаагдана.
 */
async function pinLock(device: PinDevice, pin: unknown) {
  if (!isPin(pin)) return NextResponse.json({ error: "PIN 6 оронтой тоо байна" }, { status: 400 });
  const state = await lockStateOf(device);
  if (state === "off") return NextResponse.json({ ok: true });

  if (state === "setup" || state === "reset") {
    if (state === "reset" && !(await ownerSignedInSince(device))) {
      return NextResponse.json({ error: "Эхлээд и-мэйлээрээ нэвтэрнэ үү", reset: true }, { status: 401 });
    }
    if (weakPin(pin)) {
      return NextResponse.json({ error: "Хэт амархан PIN байна (000000, 123456 г.м) — өөр PIN сонгоно уу" }, { status: 400 });
    }
    // Зэрэг хоёр удаа тохируулбал эхнийх нь л үлдэнэ
    const saved = await Device.updateOne(
      { _id: device._id, "pin.hash": { $exists: false } },
      { $set: { pin: { ...(await hashPin(pin)), failures: 0, setAt: new Date() } }, $unset: { pinReset: 1 } }
    );
    if (!saved.modifiedCount) return NextResponse.json(FAILED, { status: 409 });
    await grantUnlock(device._id);
    return NextResponse.json({ ok: true });
  }

  const stored = device.pin as { hash: string; salt: string };
  if (await checkPin(pin, stored)) {
    await Device.updateOne({ _id: device._id }, { $set: { "pin.failures": 0 } });
    await grantUnlock(device._id);
    return NextResponse.json({ ok: true });
  }
  const after = await Device.findOneAndUpdate(
    { _id: device._id, "pin.hash": stored.hash },
    { $inc: { "pin.failures": 1 } },
    { returnDocument: "after" }
  )
    .select("pin.failures")
    .lean<{ pin?: { failures?: number } }>();
  const failures = after?.pin?.failures ?? PIN_ATTEMPTS;
  if (failures >= PIN_ATTEMPTS) {
    await Device.updateOne(
      { _id: device._id },
      { $unset: { pin: 1, unlockHash: 1, unlockedUntil: 1 }, $set: { pinReset: new Date() } }
    );
    await endThisSession(device);
    return NextResponse.json(
      { error: `PIN-ийг ${PIN_ATTEMPTS} удаа буруу орууллаа. И-мэйлээрээ дахин нэвтэрч шинэ PIN тохируулна уу.`, reset: true },
      { status: 423 }
    );
  }
  const left = PIN_ATTEMPTS - failures;
  return NextResponse.json({ error: `PIN буруу байна. ${left} оролдлого үлдлээ.`, attemptsLeft: left }, { status: 400 });
}
