import { NextResponse } from "next/server";
import { dbOne } from "@/lib/db";


export async function GET() {
  try {
    const users = await dbOne<{ n: number }>(`SELECT count() AS n FROM user GROUP ALL;`);
    return NextResponse.json({ ok: true, db: "up", users: users?.n ?? 0 });
  } catch {
    return NextResponse.json({ ok: false, db: "down" }, { status: 503 });
  }
}
