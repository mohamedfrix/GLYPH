import { NextResponse } from "next/server";
import { readSession } from "@/lib/session";
import { getUserBySub } from "@/lib/users";
import { dbAll, dbOne } from "@/lib/db";


type RoundRecord = {
  id: string;
  accepted: number;
  bonus: number;
  finished_at: string | null;
};

type SubmissionRow = {
  id: string;
  label: number;
  key_28: string | null;
  status: string;
};

export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  const session = await readSession();
  if (!session) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const user = await getUserBySub(session.sub);
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const round = await dbOne<RoundRecord>(
    `SELECT * FROM round WHERE id = type::record($round) AND user = type::record($user) LIMIT 1;`,
    { round: id, user: user.id },
  );
  if (!round) return NextResponse.json({ error: "round_not_found" }, { status: 404 });

  const count = await dbOne<{ n: number }>(
    `SELECT count() AS n FROM submission WHERE round = type::record($round) AND status = "accepted" GROUP ALL;`,
    { round: id },
  );
  const accepted = count?.n ?? 0;
  const bonus = accepted >= 10 ? 20 : 0;

  if (!round.finished_at) {
    await dbOne(
      `UPDATE round SET finished_at = time::now(), accepted = $accepted, bonus = $bonus WHERE id = type::record($round);`,
      { round: id, accepted, bonus },
    );
    if (bonus > 0) {
      await dbOne(`UPDATE user SET xp = xp + $bonus WHERE id = type::record($user);`, {
        user: user.id,
        bonus,
      });
      await dbOne(
        `CREATE xp_event SET user = type::record($user), amount = $bonus, reason = "full_round", ref = <string> $ref, created_at = time::now();`,
        { user: user.id, bonus, ref: id },
      );
    }
  }

  const submissions = await dbAll<SubmissionRow>(
    `SELECT id, label, key_28, status FROM submission WHERE round = type::record($round) ORDER BY created_at ASC;`,
    { round: id },
  );

  const awardedBonus = round.finished_at ? round.bonus : bonus;

  return NextResponse.json({
    roundId: id,
    accepted,
    bonus: awardedBonus,
    xp: accepted * 10 + awardedBonus,
    submissions,
  });
}
