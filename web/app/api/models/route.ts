import { NextResponse } from "next/server";
import { z } from "zod";
import { dbOne } from "@/lib/db";
import { readSession } from "@/lib/session";
import { getModelLeaderboard, getUserBySub } from "@/lib/users";
import { MIN_BOARD_SAMPLES, purgeExpiredModels } from "@/lib/model-ttl";
import { getUserDigits } from "@/lib/users";


const schema = z.object({
  name: z.string().trim().min(1).max(60),
  preset: z.string().min(1).max(40),
  params: z.number().int().min(1).max(2_000_000),
  datasetSize: z.number().int().min(1).max(20_000),
  accuracy: z.number().min(0).max(1),
  architecture: z.string().max(20_000).optional(),
  weights: z.string().max(16_000_000).optional(),
});

export async function GET() {
  try {
    await purgeExpiredModels();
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

  const personalCount = await getUserDigits(user.id);
  if (personalCount < MIN_BOARD_SAMPLES) {
    return NextResponse.json({
      error: "board_minimum",
      count: personalCount,
      required: MIN_BOARD_SAMPLES,
    }, { status: 403 });
  }
  await purgeExpiredModels();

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
    if (run?.id && (parsed.data.architecture || parsed.data.weights)) {
      await dbOne(
        `DELETE model_artifact WHERE model = type::record($model);`,
        { model: run.id },
      );
      await dbOne(
        `CREATE model_artifact SET
          model = type::record($model),
          architecture = $architecture,
          weights = $weights,
          created_at = time::now();`,
        {
          model: run.id,
          architecture: parsed.data.architecture ?? "",
          weights: parsed.data.weights ?? "",
        },
      );
    }
    return NextResponse.json({ ok: true, model: run });
  } catch {
    return NextResponse.json({ error: "model_not_saved" }, { status: 500 });
  }
}
