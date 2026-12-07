import { NextResponse } from "next/server";
import { z } from "zod";
import { readSession } from "@/lib/session";
import { getUserBySub, updateAvatar } from "@/lib/users";
import { avatarLevel, isAvatarOptionUnlocked } from "@/lib/avatar";
import { AVATAR_ACCESSORIES, AVATAR_HEADWEAR, type AvatarAccessory, type AvatarHeadwear } from "@/lib/avatar-accessories";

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

  const headwear = parsed.data.config.headwear as AvatarHeadwear | undefined;
  const accessory = parsed.data.config.accessory as AvatarAccessory | undefined;

  if (headwear && !AVATAR_HEADWEAR.includes(headwear)) {
    return NextResponse.json({ error: "invalid_avatar_option" }, { status: 400 });
  }
  if (accessory && !AVATAR_ACCESSORIES.includes(accessory)) {
    return NextResponse.json({ error: "invalid_avatar_option" }, { status: 400 });
  }

  const level = avatarLevel(user.xp);
  if (headwear && !isAvatarOptionUnlocked("headwear", headwear, level)) {
    return NextResponse.json({ error: "avatar_locked", option: headwear }, { status: 403 });
  }
  if (accessory && !isAvatarOptionUnlocked("accessory", accessory, level)) {
    return NextResponse.json({ error: "avatar_locked", option: accessory }, { status: 403 });
  }

  await updateAvatar(user.id, parsed.data.seed, JSON.stringify(parsed.data.config));
  return NextResponse.json({ ok: true });
}
