import { trackSchema } from "../../lib/validation";

export type Env = {
  ASSETS: Fetcher;
  SUPABASE_URL: string;
  SUPABASE_ANON_KEY: string;
  SUPABASE_SERVICE_ROLE_KEY: string;
  ACCESS_KEY_PEPPER: string;
  ALLOWED_ORIGIN?: string;
};

const attempts = new Map<string, { count: number; resetAt: number }>();

export function json(data: unknown, init: ResponseInit = {}) {
  return new Response(JSON.stringify(data), {
    ...init,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
      "x-content-type-options": "nosniff",
      ...init.headers
    }
  });
}

export function clientIp(request: Request) {
  return request.headers.get("cf-connecting-ip") || request.headers.get("x-forwarded-for") || "unknown";
}

export function enforceOrigin(request: Request, env: Env) {
  if (request.method === "GET" || request.method === "HEAD" || request.method === "OPTIONS") return true;
  const origin = request.headers.get("origin");
  const host = new URL(request.url).origin;
  const allowed = env.ALLOWED_ORIGIN || host;
  return !origin || origin === allowed;
}

export function rateLimit(key: string, limit: number, windowMs: number) {
  const now = Date.now();
  const current = attempts.get(key);
  if (!current || current.resetAt < now) {
    attempts.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  current.count += 1;
  return current.count <= limit;
}

export function timingSafeEqual(a: string, b: string) {
  if (a.length !== b.length) return false;
  let result = 0;
  for (let index = 0; index < a.length; index += 1) {
    result |= a.charCodeAt(index) ^ b.charCodeAt(index);
  }
  return result === 0;
}

function bytesToHex(bytes: Uint8Array) {
  return [...bytes].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

function randomBytes(length: number) {
  const bytes = new Uint8Array(length);
  crypto.getRandomValues(bytes);
  return bytes;
}

export function generateCaseId() {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = randomBytes(8);
  const token = [...bytes].map((byte) => alphabet[byte % alphabet.length]).join("");
  return `LKNT-${new Date().getUTCFullYear()}-${token}`;
}

export function generateAccessKey() {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = randomBytes(12);
  const token = [...bytes].map((byte) => alphabet[byte % alphabet.length]).join("");
  return `${token.slice(0, 4)}-${token.slice(4, 8)}-${token.slice(8, 12)}`;
}

export async function hashAccessKey(accessKey: string, salt = bytesToHex(randomBytes(16)), pepper = "") {
  const material = new TextEncoder().encode(`${salt}:${accessKey}:${pepper}`);
  const digest = await crypto.subtle.digest("SHA-256", material);
  return { salt, hash: bytesToHex(new Uint8Array(digest)) };
}

export async function verifyAccessKey(input: string, hash: string, salt: string, pepper: string) {
  const parsed = trackSchema.pick({ accessKey: true }).safeParse({ accessKey: input });
  if (!parsed.success) return false;
  const candidate = await hashAccessKey(input, salt, pepper);
  return timingSafeEqual(candidate.hash, hash);
}

export function redactMetadata(metadata: Record<string, unknown>) {
  const clone = { ...metadata };
  delete clone.whatHappened;
  delete clone.body;
  delete clone.reporterEmail;
  delete clone.reporterPhone;
  return clone;
}
