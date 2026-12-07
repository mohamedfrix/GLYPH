import { NextResponse } from "next/server";
import { avatarSvg, resolveAvatarConfig } from "@/lib/avatar";
import type { AvatarAccessory, AvatarHeadwear } from "@/lib/avatar-accessories";

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const config = {
    seed: params.get("seed") ?? "oracle",
    top: params.get("top") ?? undefined,
    outfit: params.get("outfit") ?? undefined,
    glasses: params.get("glasses") ?? undefined,
    skin: params.get("skin") ?? undefined,
    hair: params.get("hair") ?? undefined,
    shirt: params.get("shirt") ?? undefined,
    pants: params.get("pants") ?? undefined,
    shoes: params.get("shoes") ?? undefined,
    background: params.get("background") ?? undefined,
    headwear: (params.get("headwear") as AvatarHeadwear | null) ?? undefined,
    accessory: (params.get("accessory") as AvatarAccessory | null) ?? undefined,
  };
  const resolved = resolveAvatarConfig(config.seed, JSON.stringify(config));
  const svg = await avatarSvg(resolved, 256);
  return new NextResponse(svg, {
    headers: {
      "content-type": "image/svg+xml; charset=utf-8",
      "cache-control": "public, max-age=31536000, immutable",
    },
  });
}
