import { NextResponse } from "next/server";
import { leads } from "../../../db/schema";
import { getDb } from "../../../db";

const clean = (v: unknown, max: number) => String(v ?? "").trim().slice(0, max);
export async function POST(request: Request) {
  try {
    const b = await request.json() as Record<string, unknown>;
    const value = { name: clean(b.name,80), business: clean(b.business,100), email: clean(b.email,120), phone: clean(b.phone,30) || null, message: clean(b.message,1000), channel: clean(b.channel,20), createdAt: new Date() };
    if (!value.name || !value.business || !value.email.includes("@") || !value.message) return NextResponse.json({ ok:false }, { status:400 });
    await getDb().insert(leads).values(value);
    return NextResponse.json({ ok:true });
  } catch { return NextResponse.json({ ok:false }, { status:400 }); }
}
