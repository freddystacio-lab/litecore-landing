import { NextResponse } from "next/server";
import { analyticsEvents } from "../../../db/schema";
import { getDb } from "../../../db";
import { checkEvent } from "../leads/validate";

export async function POST(request: Request) {
  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ ok: false }, { status: 400 }); }

  // Analytics is stored only when the browser sends the visitor's explicit consent.
  const check = checkEvent(body);
  if (check.kind === "invalid") return NextResponse.json({ ok: false }, { status: 400 });

  try {
    await getDb().insert(analyticsEvents).values({ ...check.value, createdAt: new Date() });
    return NextResponse.json({ ok: true });
  } catch { return NextResponse.json({ ok: false }, { status: 500 }); }
}
