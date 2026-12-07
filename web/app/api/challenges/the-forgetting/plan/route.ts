import { NextResponse } from "next/server";
import { readSession } from "@/lib/session";
import { getUserBySub } from "@/lib/users";
import { planChallenge } from "@/lib/digit-proposer";

export async function GET() {
  const session = await readSession();
  if (!session) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const user = await getUserBySub(session.sub);
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  try {
    const plan = await planChallenge(user.id);
    return NextResponse.json({ plan });
  } catch {
    return NextResponse.json({ error: "plan_failed" }, { status: 500 });
  }
}
