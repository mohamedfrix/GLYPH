import { NextResponse } from "next/server";
import { z } from "zod";
import { readSession } from "@/lib/session";
import { getUserBySub, updateAvatar } from "@/lib/users";

const schema = z.object({
  seed: z.string().trim().min(1).max(80),
  config: z.record(z.string(), z.string().max(40)).default({}),
});

export async function POST(request: Request) {
  const session = await readSession();
  if (!session) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const user = await getUserBySub(session.sub);
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "invalid_avatar" }, { status: 400 });

  await updateAvatar(user.id, parsed.data.seed, JSON.stringify(parsed.data.config));
  return NextResponse.json({ ok: true });
}
