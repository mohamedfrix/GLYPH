import { NextResponse } from "next/server";
import { readSession } from "@/lib/session";
import { getUserBySub } from "@/lib/users";
import { dbOne } from "@/lib/db";
import { planClassic } from "@/lib/digit-proposer";

export async function POST(request: Request) {
  const session = await readSession();
  if (!session) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const user = await getUserBySub(session.sub);
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const body = (await request.json().catch(() => null)) as { mode?: unknown; target?: unknown } | null;
  const mode = body?.mode === "boss" ? "boss" : "classic";
  const target = typeof body?.target === "number" && Number.isInteger(body.target) && body.target >= 0 && body.target <= 9
    ? body.target
    : null;
  const plan = await planClassic(user.id, 10);
  const digits = mode === "boss" && target !== null ? [target] : plan.map((item) => item.digit);
  const round = await dbOne<{ id: string }>(
    `CREATE round SET
      user = type::record($user),
      campaign = type::record("campaign", "classic"),
      mode = $mode,
      digits = $digits,
      started_at = time::now();`,
    { user: user.id, mode, digits },
  );

  if (!round) return NextResponse.json({ error: "round_not_created" }, { status: 500 });

  return NextResponse.json({
    round: round.id,
    digits,
    reasons: plan.map((item) => item.reason),
  });
}
