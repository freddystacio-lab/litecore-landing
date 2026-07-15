import { NextResponse } from "next/server";
import { analyticsEvents } from "../../../db/schema";
import { getDb } from "../../../db";

export async function POST(request: Request) {
  try {
    const body = await request.json() as { event?: string; sessionId?: string; path?: string; data?: unknown };
    if (!body.event || !body.sessionId || body.event.length > 50 || body.sessionId.length > 80) return NextResponse.json({ ok: false }, { status: 400 });
    await getDb().insert(analyticsEvents).values({ sessionId: body.sessionId, event: body.event, path: String(body.path || "/").slice(0, 200), data: JSON.stringify(body.data ?? {}).slice(0, 4000), createdAt: new Date() });
    return NextResponse.json({ ok: true });
  } catch { return NextResponse.json({ ok: false }, { status: 400 }); }
}
