import { NextResponse } from "next/server";
import { and, count, eq, gt } from "drizzle-orm";
import { leads } from "../../../db/schema";
import { getDb } from "../../../db";
import { WINDOW_MS, checkLead, isThrottled } from "./validate";

export async function POST(request: Request) {
  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ ok: false }, { status: 400 }); }

  const check = checkLead(body);
  // Bots get the same answer as a real submission so they do not retry with variations; nothing is stored.
  if (check.kind === "spam") return NextResponse.json({ ok: true });
  if (check.kind === "invalid") return NextResponse.json({ ok: false, field: check.field }, { status: 400 });

  try {
    const db = getDb();
    const since = new Date(Date.now() - WINDOW_MS);
    const [forEmail] = await db.select({ n: count() }).from(leads).where(and(eq(leads.email, check.value.email), gt(leads.createdAt, since)));
    const [overall] = await db.select({ n: count() }).from(leads).where(gt(leads.createdAt, since));
    if (isThrottled(forEmail?.n ?? 0, overall?.n ?? 0)) return NextResponse.json({ ok: false }, { status: 429 });

    await db.insert(leads).values({ ...check.value, createdAt: new Date() });
    return NextResponse.json({ ok: true });
  } catch { return NextResponse.json({ ok: false }, { status: 500 }); }
}
