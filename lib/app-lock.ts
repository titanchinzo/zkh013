import "server-only";
import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import {
  generateAuthenticationOptions,
  generateRegistrationOptions,
  verifyAuthenticationResponse,
  verifyRegistrationResponse,
  type AuthenticationResponseJSON,
  type RegistrationResponseJSON,
} from "@simplewebauthn/server";
import type { NextRequest } from "next/server";

// Апп түгжээ — WebAuthn (passkey). Утас өөрийн түгжээгээр (хурууны хээ, царай, PIN, хээ зурах) хэрэглэгчийг
// баталгаажуулж (userVerification: required), зөвхөн тухайн утсанд байгаа нууц түлхүүрээр гарын үсэг зурна. Сервер
// нийтийн түлхүүрээр нь шалгана. Аппын API-г хаах нь lib/device.ts-д.

const RP_NAME = "013 анги";
const TIMEOUT_MS = 120_000;
/** Challenge-ийн хүчинтэй хугацаа */
export const CHALLENGE_TTL_MS = 3 * 60_000;

type StoredLock = { credentialId: string; publicKey: Buffer; counter: number; transports?: string[] };

/**
 * WebAuthn-ий домэйн, origin. Production-д сайтын албан ёсны хаяг (NEXT_PUBLIC_SITE_URL — https://unit013.mn),
 * хөгжүүлэлтэд хүсэлтийн хаяг (http://localhost:3100). WebAuthn зөвхөн https (эсвэл localhost) дээр ажиллана.
 */
function site(req: NextRequest) {
  const configured = process.env.NODE_ENV === "production" ? process.env.NEXT_PUBLIC_SITE_URL : undefined;
  const url = new URL(configured || req.nextUrl.origin);
  return { rpID: url.hostname, origin: url.origin };
}

/** Анх тохируулах: утасны түгжээгээр баталгаажуулдаг, зөвхөн энэ утсанд (platform) түлхүүр үүсгэнэ */
export function setupOptions(req: NextRequest, deviceId: string, userName: string) {
  return generateRegistrationOptions({
    rpName: RP_NAME,
    rpID: site(req).rpID,
    userID: new TextEncoder().encode(deviceId),
    userName,
    userDisplayName: userName,
    timeout: TIMEOUT_MS,
    attestationType: "none",
    authenticatorSelection: { authenticatorAttachment: "platform", userVerification: "required", residentKey: "discouraged" },
  });
}

/** Түгжээ тайлах: энэ утсанд тохируулсан түлхүүрээр, утасны түгжээгээр баталгаажуулна */
export function unlockOptions(req: NextRequest, lock: StoredLock) {
  return generateAuthenticationOptions({
    rpID: site(req).rpID,
    allowCredentials: [{ id: lock.credentialId, transports: lock.transports }],
    userVerification: "required",
    timeout: TIMEOUT_MS,
  });
}

/** Тохируулсан түлхүүрийг шалгана — амжилттай бол хадгалах өгөгдөл */
export async function verifySetup(req: NextRequest, response: RegistrationResponseJSON, challenge: string) {
  const { rpID, origin } = site(req);
  const result = await verifyRegistrationResponse({
    response,
    expectedChallenge: challenge,
    expectedOrigin: origin,
    expectedRPID: rpID,
    requireUserVerification: true,
  });
  if (!result.verified) return null;
  const { credential } = result.registrationInfo;
  return {
    credentialId: credential.id,
    publicKey: Buffer.from(credential.publicKey),
    counter: credential.counter,
    transports: credential.transports ?? [],
  };
}

/** Түгжээ тайлахыг шалгана — амжилттай бол шинэ тоолуур, үгүй бол null */
export async function verifyUnlock(
  req: NextRequest,
  response: AuthenticationResponseJSON,
  challenge: string,
  lock: StoredLock
): Promise<number | null> {
  if (response.id !== lock.credentialId) return null;
  const { rpID, origin } = site(req);
  const result = await verifyAuthenticationResponse({
    response,
    expectedChallenge: challenge,
    expectedOrigin: origin,
    expectedRPID: rpID,
    credential: {
      id: lock.credentialId,
      publicKey: new Uint8Array(lock.publicKey),
      counter: lock.counter,
      transports: lock.transports,
    },
    requireUserVerification: true,
  });
  return result.verified ? result.authenticationInfo.newCounter : null;
}

// --- Компьютерийн апп түгжээ: 6 оронтой PIN ---
// Windows, Ubuntu компьютерт утас шиг хурууны хээ, царайны түгжээ (WebAuthn platform) байхгүй тул компьютерийн аппыг
// PIN-ээр нээнэ. Сервер зөвхөн scrypt hash-ийг хадгална. Дараалан PIN_ATTEMPTS удаа буруу оруулбал PIN устаж, хүн
// и-мэйлээрээ дахин нэвтэрч (Clerk) шинэ PIN тохируулна — PIN-ийг таах боломжгүй.

export const PIN_LENGTH = 6;
export const PIN_ATTEMPTS = 5;

const scryptAsync = (pin: string, salt: string) =>
  new Promise<Buffer>((resolve, reject) => scrypt(pin, salt, 32, (err, key) => (err ? reject(err) : resolve(key))));

/** 6 оронтой тоо эсэх */
export const isPin = (value: unknown): value is string => typeof value === "string" && /^\d{6}$/.test(value);

/** Хэт амархан таагдах PIN: бүгд ижил (000000), дараалсан (123456, 654321) */
export function weakPin(pin: string) {
  if (/^(\d)\1+$/.test(pin)) return true;
  const digits = [...pin].map(Number);
  const steps = new Set(digits.slice(1).map((d, i) => (d - digits[i] + 10) % 10));
  return steps.size === 1 && (steps.has(1) || steps.has(9));
}

export async function hashPin(pin: string) {
  const salt = randomBytes(16).toString("base64");
  return { hash: (await scryptAsync(pin, salt)).toString("base64"), salt };
}

export async function checkPin(pin: string, stored: { hash: string; salt: string }) {
  const expected = Buffer.from(stored.hash, "base64");
  const actual = await scryptAsync(pin, stored.salt);
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}
