import assert from "node:assert/strict";
import test from "node:test";
import { MAX_GLOBAL, MAX_PER_EMAIL, MIN_FILL_MS, checkEvent, checkLead, isThrottled } from "../app/api/leads/validate.ts";

const lead = (over = {}) => ({
  name: "Ana Prueba", business: "Veterinaria Demo", email: "Ana@Example.COM", phone: "+56 9 1234 5678",
  message: "Quiero ordenar la agenda.", channel: "whatsapp", website: "", elapsedMs: MIN_FILL_MS + 500, ...over,
});

test("accepts a complete lead and normalizes it", () => {
  const r = checkLead(lead());
  assert.equal(r.kind, "ok");
  assert.equal(r.value.email, "ana@example.com");
  assert.equal(r.value.channel, "whatsapp");
  assert.equal("website" in r.value, false);
  assert.equal("elapsedMs" in r.value, false);
});

test("treats a filled honeypot or a too-fast submit as spam", () => {
  assert.equal(checkLead(lead({ website: "http://spam.example" })).kind, "spam");
  assert.equal(checkLead(lead({ elapsedMs: 300 })).kind, "spam");
  assert.equal(checkLead(lead({ elapsedMs: undefined })).kind, "spam");
});

test("rejects invalid fields", () => {
  assert.deepEqual(checkLead(lead({ name: "  " })), { kind: "invalid", field: "name" });
  assert.deepEqual(checkLead(lead({ email: "sin-arroba" })), { kind: "invalid", field: "email" });
  assert.deepEqual(checkLead(lead({ email: "a@b" })), { kind: "invalid", field: "email" });
  assert.deepEqual(checkLead(lead({ phone: "llámame" })), { kind: "invalid", field: "phone" });
  assert.deepEqual(checkLead(lead({ message: "" })), { kind: "invalid", field: "message" });
  assert.deepEqual(checkLead(null), { kind: "invalid", field: "body" });
});

test("optional phone and unknown channel fall back safely", () => {
  const r = checkLead(lead({ phone: "", channel: "<script>" }));
  assert.equal(r.kind, "ok");
  assert.equal(r.value.phone, null);
  assert.equal(r.value.channel, "email");
});

test("throttles per email and overall", () => {
  assert.equal(isThrottled(0, 0), false);
  assert.equal(isThrottled(MAX_PER_EMAIL - 1, MAX_GLOBAL - 1), false);
  assert.equal(isThrottled(MAX_PER_EMAIL, 0), true);
  assert.equal(isThrottled(0, MAX_GLOBAL), true);
});

test("analytics events require explicit consent and a known shape", () => {
  const ok = { consent: "accepted", event: "page_view", sessionId: "s-1", path: "/", data: { a: 1 } };
  assert.equal(checkEvent(ok).kind, "ok");
  assert.deepEqual(checkEvent({ ...ok, consent: undefined }), { kind: "invalid", reason: "consent" });
  assert.deepEqual(checkEvent({ ...ok, consent: "rejected" }), { kind: "invalid", reason: "consent" });
  assert.deepEqual(checkEvent({ ...ok, event: "DROP TABLE" }), { kind: "invalid", reason: "event" });
  assert.deepEqual(checkEvent({ ...ok, sessionId: "x".repeat(81) }), { kind: "invalid", reason: "sessionId" });
});
