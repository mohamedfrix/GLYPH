import { NextResponse } from "next/server";
import { readSession } from "@/lib/session";
import { getUserBySub } from "@/lib/users";
import { dbOne } from "@/lib/db";
import { getChallengePlan } from "@/lib/challenge";

export async function POST() {
  const session = await readSession();
  if (!session) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const user = await getUserBySub(session.sub);
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const round = await dbOne<{ id: string }>(
    `CREATE round SET
      user = type::record($user),
      campaign = type::record("campaign", "classic"),
      mode = "classic",
      started_at = time::now();`,
    { user: user.id },
  );

  if (!round) return NextResponse.json({ error: "round_not_created" }, { status: 500 });
  const plan = await getChallengePlan(user.id, 10);

  return NextResponse.json({
    round: round.id,
    digits: plan.map((item) => item.digit),
    reasons: plan.map((item) => item.reason),
  });
}
