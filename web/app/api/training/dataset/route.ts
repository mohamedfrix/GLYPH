import { NextResponse } from "next/server";
import { dbAll } from "@/lib/db";
import { readSession } from "@/lib/session";
import { getUserBySub } from "@/lib/users";


export async function GET() {
  const session = await readSession();
  if (!session) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const user = await getUserBySub(session.sub);
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const [submissions, challenge, submissionCounts, challengeCounts] = await Promise.all([
    dbAll<{ label: number; key_28: string | null; style: string | null }>(
      `SELECT label, key_28, style FROM submission
        WHERE user = type::record($id) AND status = "accepted" AND round.mode != "boss" AND key_28 != ""
        ORDER BY created_at DESC LIMIT 2000;`,
      { id: user.id },
    ),
    dbAll<{ label: number; key_28: string | null }>(
      `SELECT label, key_28 FROM challenge_sample
        WHERE user = type::record($id) AND status = "accepted" AND round.mode != "boss" AND key_28 != ""
        ORDER BY created_at DESC LIMIT 2000;`,
      { id: user.id },
    ),
    dbAll<{ label: number; n: number }>(
      `SELECT label, count() AS n FROM submission
        WHERE user = type::record($id) AND status = "accepted" AND round.mode != "boss"
        GROUP BY label ORDER BY label ASC;`,
      { id: user.id },
    ),
    dbAll<{ label: number; n: number }>(
      `SELECT label, count() AS n FROM challenge_sample
        WHERE user = type::record($id) AND status = "accepted" AND round.mode != "boss"
        GROUP BY label ORDER BY label ASC;`,
      { id: user.id },
    ),
  ]);

  const mergedCounts = new Map<number, number>();
  for (const row of [...submissionCounts, ...challengeCounts]) {
    mergedCounts.set(row.label, (mergedCounts.get(row.label) ?? 0) + row.n);
  }
  const counts = Array.from(mergedCounts.entries())
    .map(([label, n]) => ({ label, n }))
    .sort((a, b) => a.label - b.label);
  const samples = [...submissions, ...challenge.map((sample) => ({ ...sample, style: "challenge" }))];

  return NextResponse.json({
    samples: samples
      .filter((sample) => typeof sample.key_28 === "string" && sample.key_28.startsWith("data:image/"))
      .map((sample) => ({ label: sample.label, image: sample.key_28, style: sample.style })),
    counts,
  });
}
