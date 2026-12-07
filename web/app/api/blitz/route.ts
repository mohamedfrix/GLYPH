import { NextResponse } from "next/server";
import { readSession } from "@/lib/session";
import { getUserBySub } from "@/lib/users";
import { dbOne } from "@/lib/db";
import { planBlitz } from "@/lib/digit-proposer";

export async function POST() {
  const session = await readSession();
  if (!session) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const user = await getUserBySub(session.sub);
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const plan = await planBlitz(user.id);
  // Blitz uses ten prompt slots; reuse the six-class plan if needed.
  const digits = Array.from({ length: 10 }, (_, index) => plan[index % plan.length].digit);
  const reasons = Array.from({ length: 10 }, (_, index) => plan[index % plan.length].reason);

  const round = await dbOne<{ id: string }>(
    `CREATE round SET
      user = type::record($user),
      campaign = type::record("campaign", "classic"),
      mode = "blitz",
      digits = $digits,
      started_at = time::now();`,
    { user: user.id, digits },
  );
  if (!round) return NextResponse.json({ error: "round_not_created" }, { status: 500 });

  return NextResponse.json({ round: round.id, digits, reasons });
}
