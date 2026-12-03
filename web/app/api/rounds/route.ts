import { NextResponse } from "next/server";
import { readSession } from "@/lib/session";
import { getUserBySub } from "@/lib/users";
import { dbOne } from "@/lib/db";


function shuffledDigits(): number[] {
  const digits = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
  for (let i = digits.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [digits[i], digits[j]] = [digits[j], digits[i]];
  }
  return digits;
}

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

  return NextResponse.json({ round: round.id, digits: shuffledDigits() });
}
