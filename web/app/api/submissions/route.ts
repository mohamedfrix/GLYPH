import { NextResponse } from "next/server";
import { z } from "zod";
import { cookies } from "next/headers";
import { readSession } from "@/lib/session";
import { getUserBySub } from "@/lib/users";
import { dbOne, dbQuery } from "@/lib/db";


const bodySchema = z.object({
  roundId: z.string().min(1),
  label: z.number().int().min(0).max(9),
  strokes: z.array(z.array(z.tuple([z.number(), z.number()]))).max(80),
  inkRatio: z.number().min(0).max(1),
  bbox: z.object({
    x: z.number().min(0),
    y: z.number().min(0),
    w: z.number().min(0).max(560),
    h: z.number().min(0).max(560),
  }),
  strokeWidth: z.number().min(1).max(120).default(34),
  components: z.number().int().min(0).max(10).default(1),
  durationMs: z.number().int().min(0).max(60_000).default(0),
  pointerType: z.string().max(20).default("mouse"),
  image28: z.string().max(40_000).optional(),
  image112: z.string().max(120_000).optional(),
});

export async function POST(request: Request) {
  const session = await readSession();
  if (!session) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "invalid_submission" }, { status: 400 });
  }

  const body = parsed.data;
  const store = await cookies();
  const sessionType = store.get("glyph_session_type")?.value === "kiosk" ? "kiosk" : "home";
  const user = await getUserBySub(session.sub);
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const round = await dbOne<{ id: string; accepted: number; mode?: string; digits?: number[] | null }>(
    `SELECT * FROM round WHERE id = type::record($round) AND user = type::record($user) LIMIT 1;`,
    { round: body.roundId, user: user.id },
  );
  if (!round) return NextResponse.json({ error: "round_not_found" }, { status: 404 });
  if (Array.isArray(round.digits) && round.digits.length > 0 && !round.digits.includes(body.label)) {
    return NextResponse.json({ error: "invalid_label_for_round" }, { status: 422 });
  }
  if (round.mode !== "blitz" && round.accepted >= 10) {
    return NextResponse.json({ error: "round_full" }, { status: 409 });
  }

  const valid =
    body.inkRatio >= 0.03 &&
    body.inkRatio <= 0.35 &&
    body.bbox.w >= 140 &&
    body.bbox.h >= 140 &&
    body.bbox.w <= 504 &&
    body.bbox.h <= 504;

  if (!valid) {
    return NextResponse.json({ error: "quality_gate_failed" }, { status: 422 });
  }

  const results = await dbQuery<unknown>(
    `BEGIN;
      CREATE submission SET
        user = type::record($user),
        round = type::record($round),
        campaign = type::record("campaign", "classic"),
        label = $label,
        split = "enrich",
        source = "public",
        session_type = $sessionType,
        consent_version = "v1",
        strokes = $strokes,
        ink_ratio = $ink,
        bbox = $bbox,
        stroke_width_px = $strokeWidth,
        components = $components,
        duration_ms = $duration,
        pointer_type = $pointer,
        key_28 = $image28,
        key_112 = $image112,
        status = "accepted",
        created_at = time::now();
      UPDATE round SET accepted = accepted + 1 WHERE id = type::record($round);
      UPDATE user SET xp = xp + 10 WHERE id = type::record($user);
      CREATE xp_event SET
        user = type::record($user),
        amount = 10,
        reason = "digit",
        ref = <string> $round,
        created_at = time::now();
    COMMIT;`,
    {
      user: user.id,
      round: body.roundId,
      label: body.label,
      strokes: body.strokes,
      ink: body.inkRatio,
      bbox: body.bbox,
      strokeWidth: body.strokeWidth,
      components: body.components,
      duration: body.durationMs,
      pointer: body.pointerType,
      image28: body.image28 ?? "",
      image112: body.image112 ?? "",
      sessionType,
    },
  );

  const created = results[1];
  const submission = Array.isArray(created)
    ? (created[0] as { id?: string } | undefined)
    : (created as { id?: string } | null);

  if (!submission?.id) return NextResponse.json({ error: "not_saved" }, { status: 500 });

  return NextResponse.json({ ok: true, xp: 10, submissionId: submission.id });
}
