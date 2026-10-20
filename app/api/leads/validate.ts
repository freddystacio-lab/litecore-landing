// Pure validation for POST /api/leads. No imports so Node's test runner can load it directly.

export const CHANNELS = ["whatsapp", "email", "phone"] as const;
export type Channel = (typeof CHANNELS)[number];

/** Submissions completed faster than this are treated as automated. */
export const MIN_FILL_MS = 2000;
/** Max leads accepted for the same email inside the window. */
export const MAX_PER_EMAIL = 3;
/** Max leads accepted in total inside the window. */
export const MAX_GLOBAL = 30;
export const WINDOW_MS = 10 * 60 * 1000;

export type LeadInput = {
  name: string;
  business: string;
  email: string;
  phone: string | null;
  message: string;
  channel: Channel;
};

export type LeadCheck =
  | { kind: "ok"; value: LeadInput }
  | { kind: "spam" }
  | { kind: "invalid"; field: string };

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE = /^[0-9+()\s-]{6,30}$/;

const clean = (v: unknown, max: number) => (typeof v === "string" || typeof v === "number" ? String(v) : "").trim().slice(0, max);

export function checkLead(body: unknown): LeadCheck {
  if (!body || typeof body !== "object") return { kind: "invalid", field: "body" };
  const b = body as Record<string, unknown>;

  // Honeypot filled or form submitted implausibly fast: likely a bot.
  if (clean(b.website, 200)) return { kind: "spam" };
  const elapsed = Number(b.elapsedMs);
  if (!Number.isFinite(elapsed) || elapsed < MIN_FILL_MS) return { kind: "spam" };

  const value: LeadInput = {
    name: clean(b.name, 80),
    business: clean(b.business, 100),
    email: clean(b.email, 120).toLowerCase(),
    phone: clean(b.phone, 30) || null,
    message: clean(b.message, 1000),
    channel: (CHANNELS as readonly string[]).includes(clean(b.channel, 20)) ? (clean(b.channel, 20) as Channel) : "email",
  };

  if (!value.name) return { kind: "invalid", field: "name" };
  if (!value.business) return { kind: "invalid", field: "business" };
  if (!EMAIL.test(value.email)) return { kind: "invalid", field: "email" };
  if (value.phone && !PHONE.test(value.phone)) return { kind: "invalid", field: "phone" };
  if (!value.message) return { kind: "invalid", field: "message" };
  return { kind: "ok", value };
}

export function isThrottled(recentForEmail: number, recentGlobal: number): boolean {
  return recentForEmail >= MAX_PER_EMAIL || recentGlobal >= MAX_GLOBAL;
}

const EVENT_NAME = /^[a-z][a-z_]{0,49}$/;

/** Validates POST /api/events; analytics is stored only with explicit consent. */
export function checkEvent(body: unknown):
  | { kind: "ok"; value: { event: string; sessionId: string; path: string; data: string } }
  | { kind: "invalid"; reason: string } {
  if (!body || typeof body !== "object") return { kind: "invalid", reason: "body" };
  const b = body as Record<string, unknown>;
  if (b.consent !== "accepted") return { kind: "invalid", reason: "consent" };
  if (typeof b.event !== "string" || !EVENT_NAME.test(b.event)) return { kind: "invalid", reason: "event" };
  if (typeof b.sessionId !== "string" || !b.sessionId || b.sessionId.length > 80) return { kind: "invalid", reason: "sessionId" };
  return {
    kind: "ok",
    value: {
      event: b.event,
      sessionId: b.sessionId,
      path: String(b.path || "/").slice(0, 200),
      data: JSON.stringify(b.data ?? {}).slice(0, 4000),
    },
  };
}
