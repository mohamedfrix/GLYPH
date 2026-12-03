import { NextResponse } from "next/server";
import { z } from "zod";
import { readSession } from "@/lib/session";
import { setGroup } from "@/lib/users";


const bodySchema = z.object({
  group: z.enum(["g1", "g2", "g3", "g4", "g5", "g6", "g7", "g8", "g9", "g10"]),
});

export async function POST(request: Request) {
  const session = await readSession();
  if (!session) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "invalid_group" }, { status: 400 });

  const user = await setGroup(session.sub, parsed.data.group);
  if (!user) return NextResponse.json({ error: "group_not_found" }, { status: 404 });

  return NextResponse.json({ user });
}
