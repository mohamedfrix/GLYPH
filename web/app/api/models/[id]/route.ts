import { NextResponse } from "next/server";
import { dbOne } from "@/lib/db";
import { MODEL_TTL_HOURS, modelExpiresAt, purgeExpiredModels } from "@/lib/model-ttl";

type ModelDetail = {
  id: string;
  name: string;
  preset: string;
  params: number;
  dataset_size: number;
  accuracy: number;
  created_at: string;
  user_name?: string;
  avatar_seed?: string | null;
  architecture?: string | null;
  weights?: string | null;
};

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const includeWeights = new URL(request.url).searchParams.get("weights") !== "0";
  await purgeExpiredModels();
  const model = await dbOne<ModelDetail>(
    `SELECT *, user.name AS user_name, user.avatar_seed AS avatar_seed
      FROM model_run
      WHERE id = type::record($id) AND created_at > time::now() - 6h
      LIMIT 1;`,
    { id },
  );
  if (!model) return NextResponse.json({ error: "model_not_found" }, { status: 404 });
  const artifact = await dbOne<{ architecture?: string; weights?: string }>(
    includeWeights
      ? `SELECT architecture, weights FROM model_artifact
          WHERE model = type::record($id)
          ORDER BY created_at DESC LIMIT 1;`
      : `SELECT architecture FROM model_artifact
          WHERE model = type::record($id)
          ORDER BY created_at DESC LIMIT 1;`,
    { id },
  );
  return NextResponse.json({
    model: {
      ...model,
      ...artifact,
      expires_at: modelExpiresAt(model.created_at),
      ttl_hours: MODEL_TTL_HOURS,
    },
  });
}
