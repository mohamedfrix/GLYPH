import { NextResponse } from "next/server";
import { z } from "zod";
import { cookies } from "next/headers";
import { readSession } from "@/lib/session";
import { getUserBySub } from "@/lib/users";
import { dbOne, dbQuery } from "@/lib/db";

const bodySchema = z.object({
  runId: z.string().min(1),
  digit: z.number().int().min(0).max(9),
  split: z.enum(["train", "test"]),
  stage: z.enum(["A", "B"]),
  strokes: z.array(z.array(z.tuple([z.number(), z.number()]))).max(80),
  inkRatio: z.number().min(0).max(1),
  bbox: z.object({
    x: z.number().min(0),
    y: z.number().min(0),
    w: z.number().min(0).max(560),
    h: z.number().min(0).max(560),
  }),
  strokeWidth: z.number().min(1).max(120).default(34),
  durationMs: z.number().int().min(0).max(120_000).default(0),
  pointerType: z.string().max(20).default("mouse"),
  image28: z.string().min(1).max(40_000),
  image112: z.string().min(1).max(120_000),
});

export async function POST(request: Request) {
  const session = await readSession();
  if (!session) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "invalid_sample" }, { status: 400 });
  }

  const user = await getUserBySub(session.sub);
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const body = parsed.data;
  const store = await cookies();
  const sessionType = store.get("glyph_session_type")?.value === "kiosk" ? "kiosk" : "home";
  const run = await dbOne<{ id: string; old_pair: number[]; new_pair: number[] }>(
    `SELECT id, old_pair, new_pair FROM challenge_run
      WHERE id = type::record($run) AND user = type::record($user)
      LIMIT 1;`,
    { run: body.runId, user: user.id },
  );
  if (!run) return NextResponse.json({ error: "run_not_found" }, { status: 404 });

  const allowed = body.stage === "A" ? run.old_pair : run.new_pair;
  if (!allowed.includes(body.digit)) {
    return NextResponse.json({ error: "invalid_digit_for_stage" }, { status: 422 });
  }

  const minWidth = body.digit === 1 ? 30 : 140;
  const valid =
    body.inkRatio >= 0.03 &&
    body.inkRatio <= 0.35 &&
    body.bbox.w >= minWidth &&
    body.bbox.h >= 140 &&
    body.bbox.w <= 504 &&
    body.bbox.h <= 504;
  if (!valid) return NextResponse.json({ error: "quality_gate_failed" }, { status: 422 });

  const rows = await dbQuery<{ id?: string }>(
    `CREATE challenge_sample SET
      run = type::record($run),
      user = type::record($user),
      challenge = "the-forgetting",
      stage = $stage,
      digit = $digit,
      split = $split,
      strokes = $strokes,
      ink_ratio = $ink,
      bbox = $bbox,
      stroke_width_px = $strokeWidth,
      duration_ms = $duration,
      pointer_type = $pointer,
      key_28 = $image28,
      key_112 = $image112,
      source = "public",
      session_type = $sessionType,
      consent_version = "v1",
      game_mode = "challenge",
      status = "accepted",
      created_at = time::now();`,
    {
      run: body.runId,
      user: user.id,
      stage: body.stage,
      digit: body.digit,
      split: body.split,
      strokes: body.strokes,
      ink: body.inkRatio,
      bbox: body.bbox,
      strokeWidth: body.strokeWidth,
      duration: body.durationMs,
      pointer: body.pointerType,
      image28: body.image28,
      image112: body.image112,
      sessionType,
    },
  );

  const created = Array.isArray(rows[0]) ? rows[0][0] : rows[0];
  if (!created?.id) return NextResponse.json({ error: "not_saved" }, { status: 500 });

  return NextResponse.json({ ok: true, sampleId: created.id });
}


const patchSchema = z.object({
  sampleId: z.string().min(1),
  digit: z.number().int().min(0).max(9),
});

export async function PATCH(request: Request) {
  const session = await readSession();
  if (!session) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const parsed = patchSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "invalid_relabel" }, { status: 400 });
  }

  const user = await getUserBySub(session.sub);
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const sample = await dbOne<{ id: string; stage: string; run: string; digit: number; original_digit?: number | null; relabel_count?: number | null }>(
    `SELECT id, stage, run, digit, original_digit, relabel_count FROM challenge_sample
      WHERE id = type::record($sample) AND user = type::record($user)
      LIMIT 1;`,
    { sample: parsed.data.sampleId, user: user.id },
  );
  if (!sample) return NextResponse.json({ error: "sample_not_found" }, { status: 404 });

  const run = await dbOne<{ old_pair: number[]; new_pair: number[] }>(
    `SELECT old_pair, new_pair FROM challenge_run
      WHERE id = type::record($run) AND user = type::record($user)
      LIMIT 1;`,
    { run: sample.run, user: user.id },
  );
  if (!run) return NextResponse.json({ error: "run_not_found" }, { status: 404 });

  const allowed = sample.stage === "A" ? run.old_pair : run.new_pair;
  if (!allowed.includes(parsed.data.digit)) {
    return NextResponse.json({ error: "invalid_label_for_stage" }, { status: 422 });
  }

  await dbQuery(
    `UPDATE type::record($sample) SET
      original_digit = $original,
      relabel_count = $count,
      digit = $digit,
      updated_at = time::now();`,
    {
      sample: sample.id,
      original: sample.original_digit ?? sample.digit,
      count: (sample.relabel_count ?? 0) + 1,
      digit: parsed.data.digit,
    },
  );

  return NextResponse.json({ ok: true });
}
