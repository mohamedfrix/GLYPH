import { NextResponse } from "next/server";
import { dbAll } from "@/lib/db";
import { readSession } from "@/lib/session";
import { getUserBySub } from "@/lib/users";


export async function GET() {
  const session = await readSession();
  if (!session) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const user = await getUserBySub(session.sub);
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const [samples, counts] = await Promise.all([
    dbAll<{ label: number; key_28: string | null; style: string | null }>(
      `SELECT label, key_28, style FROM submission
        WHERE user = type::record($id) AND status = "accepted" AND key_28 != ""
        ORDER BY created_at DESC LIMIT 2000;`,
      { id: user.id },
    ),
    dbAll<{ label: number; n: number }>(
      `SELECT label, count() AS n FROM submission
        WHERE user = type::record($id) AND status = "accepted"
        GROUP BY label ORDER BY label ASC;`,
      { id: user.id },
    ),
  ]);

  return NextResponse.json({
    samples: samples
      .filter((sample) => typeof sample.key_28 === "string" && sample.key_28.startsWith("data:image/"))
      .map((sample) => ({ label: sample.label, image: sample.key_28, style: sample.style })),
    counts,
  });
}
