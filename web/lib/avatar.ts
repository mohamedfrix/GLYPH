import { Avatar, Style } from "@dicebear/core";
import { get } from "@dicebear/styles";
import type { UserRecord } from "@/lib/users";
import {
  AVATAR_ACCESSORIES,
  AVATAR_HEADWEAR,
  avatarArt,
  type AvatarAccessory,
  type AvatarHeadwear,
} from "@/lib/avatar-accessories";

export type AvatarConfig = {
  seed?: string;
  top?: string;
  outfit?: string;
  glasses?: string;
  skin?: string;
  hair?: string;
  shirt?: string;
  pants?: string;
  shoes?: string;
  background?: string;
  headwear?: AvatarHeadwear;
  accessory?: AvatarAccessory;
};

export const AVATAR_DEFAULTS: Required<AvatarConfig> = {
  seed: "oracle",
  top: "short",
  outfit: "hoodie",
  glasses: "",
  skin: "e0ac69",
  hair: "2c1b18",
  shirt: "3d7bff",
  pants: "111111",
  shoes: "fff8e7",
  background: "ffd43b",
  headwear: "none",
  accessory: "none",
};

export const AVATAR_TOPS = ["short", "spiky", "bob", "longWavy", "curly", "braids", "beanie", "cap"];
export const AVATAR_OUTFITS = ["hoodie", "jacket", "plain", "overalls", "dress", "suit", "checker", "stripes"];
export const AVATAR_GLASSES = ["", "round", "square", "shades", "cat"];
export const AVATAR_COLORS = {
  skin: ["f2d3b1", "e0ac69", "c68642", "8d5524", "5c3a21"],
  hair: ["2c1b18", "8a5a34", "d9ae72", "111111", "e05a5a"],
  shirt: ["ff3ea5", "3d7bff", "3ecf6b", "ff8a3d", "fff8e7"],
  pants: ["111111", "3d7bff", "2b2b2b", "c9b8ff", "fff8e7"],
  shoes: ["fff8e7", "111111", "ff3ea5", "3d7bff"],
  background: ["ffd43b", "c9b8ff", "ffb38a", "b7e4a8", "a9d6ff", "ffb3d1"],
} as const;

let cachedStyle: Style | null = null;

async function voxelStyle(): Promise<Style> {
  if (!cachedStyle) {
    const definition = await get("voxel-art");
    if (!definition) throw new Error("Voxel Art style is unavailable");
    cachedStyle = new Style(definition);
  }
  return cachedStyle;
}

function hex(value: string | undefined): string | undefined {
  return value && /^[0-9a-f]{6}$/i.test(value) ? value : undefined;
}

export function parseAvatarConfig(raw: string | null | undefined): AvatarConfig {
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw) as AvatarConfig;
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

export function resolveAvatarConfig(
  seed: string | null | undefined,
  raw: string | null | undefined,
): Required<AvatarConfig> {
  const parsed = parseAvatarConfig(raw);
  return {
    seed: (seed || parsed.seed || AVATAR_DEFAULTS.seed).slice(0, 80),
    top: parsed.top || AVATAR_DEFAULTS.top,
    outfit: parsed.outfit || AVATAR_DEFAULTS.outfit,
    glasses: parsed.glasses ?? AVATAR_DEFAULTS.glasses,
    skin: hex(parsed.skin) ?? AVATAR_DEFAULTS.skin,
    hair: hex(parsed.hair) ?? AVATAR_DEFAULTS.hair,
    shirt: hex(parsed.shirt) ?? AVATAR_DEFAULTS.shirt,
    pants: hex(parsed.pants) ?? AVATAR_DEFAULTS.pants,
    shoes: hex(parsed.shoes) ?? AVATAR_DEFAULTS.shoes,
    background: hex(parsed.background) ?? AVATAR_DEFAULTS.background,
    headwear: AVATAR_HEADWEAR.includes(parsed.headwear as AvatarHeadwear)
      ? (parsed.headwear as AvatarHeadwear)
      : AVATAR_DEFAULTS.headwear,
    accessory: AVATAR_ACCESSORIES.includes(parsed.accessory as AvatarAccessory)
      ? (parsed.accessory as AvatarAccessory)
      : AVATAR_DEFAULTS.accessory,
  };
}

export function avatarUrl(user: Pick<UserRecord, "avatar_seed" | "avatar_config" | "google_sub">): string {
  const config = resolveAvatarConfig(user.avatar_seed ?? user.google_sub, user.avatar_config);
  return avatarUrlFromConfig(config);
}

export function avatarUrlFromConfig(config: AvatarConfig): string {
  const params = new URLSearchParams();
  for (const key of ["seed", "top", "outfit", "glasses", "skin", "hair", "shirt", "pants", "shoes", "background", "headwear", "accessory"] as const) {
    const value = config[key];
    if (value && value !== "none") params.set(key, value);
  }
  return `/api/avatar?${params.toString()}`;
}

export async function avatarSvg(config: AvatarConfig, size = 256): Promise<string> {
  const resolved = resolveAvatarConfig(config.seed, JSON.stringify(config));
  const style = await voxelStyle();
  const base = new Avatar(style, {
    seed: resolved.seed,
    size,
    topVariant: resolved.top,
    outfitVariant: resolved.outfit,
    ...(resolved.glasses ? { glassesVariant: resolved.glasses } : {}),
    skinColor: resolved.skin,
    hairColor: resolved.hair,
    shirtColor: resolved.shirt,
    pantsColor: resolved.pants,
    shoesColor: resolved.shoes,
    backgroundColor: resolved.background,
  }).toString();

  const { back, front } = avatarArt(resolved.headwear, resolved.accessory);
  if (!back && !front) return base;

  // Insert back accessories between the background rectangle and the body,
  // then place headwear and held items above the generated character.
  let composed = base;
  if (back) {
    composed = composed.replace(
      /(<rect width="128" height="128" fill="[^"]*"\/>)/,
      `$1${back}`,
    );
  }
  if (front) composed = composed.replace("</svg>", `${front}</svg>`);
  return composed;
}

export const AVATAR_UNLOCK_LEVELS = {
  top: {
    short: 1,
    spiky: 1,
    bob: 1,
    cap: 2,
    longWavy: 2,
    beanie: 3,
    curly: 3,
    braids: 4,
  },
  outfit: {
    hoodie: 1,
    plain: 1,
    jacket: 2,
    overalls: 2,
    stripes: 3,
    checker: 3,
    dress: 4,
    suit: 5,
  },
  glasses: {
    "": 1,
    round: 2,
    square: 3,
    shades: 4,
    cat: 5,
  },
  headwear: {
    none: 1,
    partyHat: 1,
    headphones: 2,
    propellerCap: 2,
    wizardHat: 3,
    cowboyHat: 3,
    flowerCrown: 4,
    crown: 5,
    halo: 6,
  },
  accessory: {
    none: 1,
    balloon: 1,
    wand: 2,
    petCat: 2,
    book: 2,
    sword: 3,
    shield: 4,
    staff: 5,
    laptop: 5,
    boombox: 6,
    wings: 7,
    jetpack: 8,
    cape: 9,
  },
} as const;

export type AvatarGroup = keyof typeof AVATAR_UNLOCK_LEVELS;

export function avatarLevel(xp: number): number {
  return Math.floor(Math.max(0, xp) / 300) + 1;
}

export function avatarOptionLevel(group: AvatarGroup, value: string): number {
  const table = AVATAR_UNLOCK_LEVELS[group] as Record<string, number>;
  return table[value] ?? 1;
}

export function isAvatarOptionUnlocked(group: AvatarGroup, value: string, level: number): boolean {
  return avatarOptionLevel(group, value) <= level;
}
