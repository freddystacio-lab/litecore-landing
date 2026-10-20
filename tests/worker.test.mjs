// Integration tests against the built worker (`npm run build` first).
// Run with: node --import ./tests/support/register.mjs --test tests/
import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { env } from "./support/cloudflare-workers-stub.mjs";
import { fakeD1 } from "./support/fake-d1.mjs";

const { default: worker } = await import(new URL("../dist/server/index.js", import.meta.url).href);

const assets = { fetch: async () => new Response("Not found", { status: 404 }) };
const ctx = { waitUntil() {}, passThroughOnException() {} };
const send = (path, init) => worker.fetch(new Request(`http://localhost${path}`, init), { ASSETS: assets }, ctx);
const post = (path, body) => send(path, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });

const validLead = {
  name: "Ana Prueba", business: "Veterinaria Demo", email: "ana@example.com", phone: "",
  message: "Quiero ordenar la agenda.", channel: "email", website: "", elapsedMs: 5000,
};

const inserts = (db, table) => db.statements.filter((s) => new RegExp(`^insert into "${table}"`, "i").test(s.sql));

beforeEach(() => { env.DB = fakeD1(); });

test("renders the landing page with form and consent dialog", async () => {
  const response = await send("/", { headers: { accept: "text/html" } });
  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type") ?? "", /^text\/html\b/i);
  const html = await response.text();
  assert.match(html, /<title>LiteCore — Orden para negocios reales<\/title>/);
  assert.match(html, /<html lang="es"/);
  assert.match(html, /Pedir una demo/);
  assert.match(html, /name="website"/);
  assert.match(html, /aria-label="Preferencias de privacidad"/);
});

test("stores a valid lead", async () => {
  const response = await post("/api/leads", validLead);
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { ok: true });
  const rows = inserts(env.DB, "leads");
  assert.equal(rows.length, 1);
  assert.ok(rows[0].params.includes("ana@example.com"));
});

test("answers ok to spam without storing anything", async () => {
  const response = await post("/api/leads", { ...validLead, website: "http://spam.example" });
  assert.equal(response.status, 200);
  assert.equal(env.DB.statements.length, 0);
});

test("rejects an invalid lead before touching the database", async () => {
  const response = await post("/api/leads", { ...validLead, email: "sin-arroba" });
  assert.equal(response.status, 400);
  assert.deepEqual(await response.json(), { ok: false, field: "email" });
  assert.equal(env.DB.statements.length, 0);
});

test("rejects malformed JSON", async () => {
  const response = await send("/api/leads", { method: "POST", headers: { "content-type": "application/json" }, body: "{" });
  assert.equal(response.status, 400);
});

test("throttles repeated leads with 429 and stores nothing", async () => {
  env.DB.count = 3;
  const response = await post("/api/leads", validLead);
  assert.equal(response.status, 429);
  assert.equal(inserts(env.DB, "leads").length, 0);
});

test("stores analytics only with consent", async () => {
  const event = { event: "page_view", sessionId: "s-1", path: "/", data: {} };
  assert.equal((await post("/api/events", event)).status, 400);
  assert.equal(inserts(env.DB, "analytics_events").length, 0);
  assert.equal((await post("/api/events", { ...event, consent: "accepted" })).status, 200);
  assert.equal(inserts(env.DB, "analytics_events").length, 1);
});
