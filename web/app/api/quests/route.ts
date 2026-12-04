import { NextResponse } from "next/server";
import { z } from "zod";
import { dbOne, dbQuery } from "@/lib/db";
import { readSession } from "@/lib/session";
import { getUserBySub } from "@/lib/users";

const bodySchema = z.object({
  kind: z.enum(["train", "test"]),
});

export async function POST(request: Request) {
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "invalid_request" }, { status: 400 });
  }

  const session = await readSession();
  if (!session) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const user = await getUserBySub(session.sub);
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const reason = `quest_${parsed.data.kind}`;
  const existing = await dbOne(
    `SELECT id FROM xp_event
      WHERE user = type::record($user)
        AND reason = $reason
        AND created_at >= time::now() - 1d
      LIMIT 1;`,
    { user: user.id, reason },
  );

  if (!existing) {
    await dbQuery(
      `CREATE xp_event SET
        user = type::record($user),
        amount = 0,
        reason = $reason,
        ref = "quest",
        created_at = time::now();`,
      { user: user.id, reason },
    );
  }

  return NextResponse.json({ ok: true, kind: parsed.data.kind });
}
