import { NextResponse } from "next/server";
import { readSession } from "@/lib/session";
import { getUserBySub } from "@/lib/users";


export async function GET() {
  const session = await readSession();
  if (!session) return NextResponse.json({ user: null });

  const user = await getUserBySub(session.sub);
  return NextResponse.json({ user });
}
