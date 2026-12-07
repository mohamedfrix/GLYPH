import { NextResponse } from "next/server";
import { readSession } from "@/lib/session";
import { getUserBySub } from "@/lib/users";
import { dbOne } from "@/lib/db";
import { isAllowedChallengeDigits, planChallenge } from "@/lib/digit-proposer";

export async function POST(request: Request) {
  const session = await readSession();
  if (!session) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const user = await getUserBySub(session.sub);
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const body = (await request.json().catch(() => null)) as { digits?: unknown } | null;
  let plan = await planChallenge(user.id);
  if (isAllowedChallengeDigits(body?.digits)) {
    plan = {
      ...plan,
      digits: body.digits,
      oldPair: [body.digits[0], body.digits[1]],
      newPair: [body.digits[2], body.digits[3]],
    };
  }

  const run = await dbOne<{ id: string }>(
    `CREATE challenge_run SET
      user = type::record($user),
      challenge = "the-forgetting",
      digits = $digits,
      old_pair = $oldPair,
      new_pair = $newPair,
      stage = "A",
      status = "collecting",
      created_at = time::now();`,
    {
      user: user.id,
      digits: plan.digits,
      oldPair: plan.oldPair,
      newPair: plan.newPair,
    },
  );

  if (!run?.id) return NextResponse.json({ error: "run_not_created" }, { status: 500 });
  return NextResponse.json({ run: run.id, plan });
}
