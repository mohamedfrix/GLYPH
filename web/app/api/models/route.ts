import { NextResponse } from "next/server";
import { z } from "zod";
import { dbOne } from "@/lib/db";
import { readSession } from "@/lib/session";
import { getModelLeaderboard, getUserBySub } from "@/lib/users";


const schema = z.object({
  name: z.string().trim().min(1).max(60),
  preset: z.string().min(1).max(40),
  params: z.number().int().min(1).max(2_000_000),
  datasetSize: z.number().int().min(1).max(20_000),
  accuracy: z.number().min(0).max(1),
});

export async function GET() {
  try {
    return NextResponse.json({ models: await getModelLeaderboard(20) });
  } catch {
    return NextResponse.json({ models: [] });
  }
}

export async function POST(request: Request) {
  const session = await readSession();
  if (!session) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const user = await getUserBySub(session.sub);
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "invalid_model" }, { status: 400 });

  try {
    const run = await dbOne<{ id: string }>(
      `CREATE model_run SET
        user = type::record($user),
        name = $name,
        preset = $preset,
        params = $params,
        dataset_size = $datasetSize,
        accuracy = $accuracy,
        created_at = time::now();`,
      {
        user: user.id,
        name: parsed.data.name,
        preset: parsed.data.preset,
        params: parsed.data.params,
        datasetSize: parsed.data.datasetSize,
        accuracy: parsed.data.accuracy,
      },
    );
    return NextResponse.json({ ok: true, model: run });
  } catch {
    return NextResponse.json({ error: "model_not_saved" }, { status: 500 });
  }
}
