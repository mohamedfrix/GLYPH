import { NextResponse } from "next/server";
import { dbAll, dbOne } from "@/lib/db";
import { readSession } from "@/lib/session";
import { getUserBySub } from "@/lib/users";

const PUBLIC_EVAL_MIN = 500;
const PER_CLASS = 10;

type PublicRow = { label: number; key_28: string | null };

function shuffle<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export async function GET() {
  const session = await readSession();
  if (!session) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const user = await getUserBySub(session.sub);
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const [submissions, challenge] = await Promise.all([
    dbOne<{ n: number }>(
      `SELECT count() AS n FROM submission WHERE status = "accepted" AND round.mode != "boss" GROUP ALL;`,
    ),
    dbOne<{ n: number }>(
      `SELECT count() AS n FROM challenge_sample WHERE status = "accepted" GROUP ALL;`,
    ),
  ]);
  const publicCount = (submissions?.n ?? 0) + (challenge?.n ?? 0);

  if (publicCount < PUBLIC_EVAL_MIN) {
    return NextResponse.json({
      source: "mnist",
      publicCount,
      threshold: PUBLIC_EVAL_MIN,
      samples: [],
    });
  }

  const [submissionRows, challengeRows] = await Promise.all([
    dbAll<PublicRow>(
      `SELECT label, key_28 FROM submission
        WHERE status = "accepted" AND round.mode != "boss" AND key_28 != "" AND user != type::record($id)
        ORDER BY created_at DESC LIMIT 2500;`,
      { id: user.id },
    ),
    dbAll<PublicRow>(
      `SELECT label, key_28 FROM challenge_sample
        WHERE status = "accepted" AND key_28 != "" AND user != type::record($id)
        ORDER BY created_at DESC LIMIT 2500;`,
      { id: user.id },
    ),
  ]);

  const byLabel = new Map<number, PublicRow[]>();
  for (const row of shuffle([...submissionRows, ...challengeRows])) {
    if (typeof row.key_28 !== "string" || !row.key_28.startsWith("data:image/")) continue;
    const group = byLabel.get(row.label) ?? [];
    group.push(row);
    byLabel.set(row.label, group);
  }

  const samples: { label: number; image: string }[] = [];
  for (let label = 0; label < 10; label += 1) {
    const group = byLabel.get(label) ?? [];
    if (group.length < PER_CLASS) {
      return NextResponse.json({
        source: "mnist",
        publicCount,
        threshold: PUBLIC_EVAL_MIN,
        reason: "class_coverage",
        samples: [],
      });
    }
    for (const row of group.slice(0, PER_CLASS)) {
      samples.push({ label, image: row.key_28 as string });
    }
  }

  return NextResponse.json({
    source: "public",
    publicCount,
    threshold: PUBLIC_EVAL_MIN,
    samples,
  });
}
