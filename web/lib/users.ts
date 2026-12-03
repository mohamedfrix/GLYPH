import { dbAll, dbOne, dbQuery } from "@/lib/db";

export type UserRecord = {
  id: string;
  google_sub: string;
  email: string;
  name: string;
  avatar_url: string | null;
  group_id: string | null;
  group_code: string | null;
  role: string;
  xp: number;
  streak: number;
  last_day: string | null;
  created_at: string;
};

export type GroupRecord = {
  id: string;
  name: string;
  code: string;
  color: string;
};

export type GoogleUserInput = {
  sub: string;
  email: string;
  name: string;
  picture: string | null;
};

const SELECT_USER = `SELECT *, group_id.code AS group_code FROM user WHERE google_sub = $sub LIMIT 1;`;

export async function getUserBySub(sub: string): Promise<UserRecord | null> {
  return dbOne<UserRecord>(SELECT_USER, { sub });
}

export async function upsertGoogleUser(input: GoogleUserInput): Promise<UserRecord> {
  const existing = await getUserBySub(input.sub);

  if (!existing) {
    await dbOne<UserRecord>(
      `CREATE user SET
        google_sub = $sub,
        email = $email,
        name = $name,
        avatar_url = $avatar,
        role = "player",
        xp = 0,
        streak = 0,
        created_at = time::now();`,
      { sub: input.sub, email: input.email, name: input.name, avatar: input.picture },
    );
  } else {
    await dbOne<UserRecord>(
      `UPDATE user SET email = $email, name = $name, avatar_url = $avatar
        WHERE google_sub = $sub;`,
      { sub: input.sub, email: input.email, name: input.name, avatar: input.picture },
    );
  }

  const user = await getUserBySub(input.sub);
  if (!user) throw new Error("Could not create the user");
  return user;
}

export async function createGuestUser(): Promise<UserRecord> {
  const suffix = crypto.randomUUID();
  const sub = `guest:${suffix}`;

  await dbOne<UserRecord>(
    `CREATE user SET
      google_sub = $sub,
      email = $email,
      name = "Guest",
      role = "guest",
      xp = 0,
      streak = 0,
      created_at = time::now();`,
    { sub, email: `guest+${suffix.slice(0, 8)}@glyph.local` },
  );

  const user = await getUserBySub(sub);
  if (!user) throw new Error("Could not create the guest user");
  return user;
}

export async function mergeGuestIntoUser(guest: UserRecord, user: UserRecord): Promise<void> {
  if (guest.role !== "guest" || guest.id === user.id) return;

  await dbQuery(
    `BEGIN;
      UPDATE submission SET user = type::record($new) WHERE user = type::record($old);
      UPDATE round SET user = type::record($new) WHERE user = type::record($old);
      UPDATE xp_event SET user = type::record($new) WHERE user = type::record($old);
      UPDATE user SET xp = xp + $xp WHERE id = type::record($new);
      DELETE type::record($old);
    COMMIT;`,
    { old: guest.id, new: user.id, xp: guest.xp },
  );
}

export async function setGroup(sub: string, code: string): Promise<UserRecord | null> {
  const group = await dbOne<GroupRecord>(`SELECT * FROM type::record("group", $code) LIMIT 1;`, { code });
  if (!group) return null;

  await dbOne<UserRecord>(
    `UPDATE user SET group_id = type::record("group", $code), group_code = $code
      WHERE google_sub = $sub AND group_id = NONE;`,
    { sub, code },
  );

  return getUserBySub(sub);
}

export async function listGroups(): Promise<GroupRecord[]> {
  const groups = await dbAll<GroupRecord>(`SELECT * FROM group;`);
  return groups.sort((a, b) => {
    const aNum = Number(a.code.replace(/[^0-9]/g, ""));
    const bNum = Number(b.code.replace(/[^0-9]/g, ""));
    return aNum - bNum;
  });
}

export async function getPlatformStats(): Promise<{
  accepted: number;
  players: number;
  perLabel: { label: number; n: number }[];
}> {
  const [accepted, players, perLabel] = await Promise.all([
    dbOne<{ n: number }>(`SELECT count() AS n FROM submission WHERE status = "accepted" GROUP ALL;`),
    dbOne<{ n: number }>(`SELECT count() AS n FROM user WHERE role = "player" GROUP ALL;`),
    dbAll<{ label: number; n: number }>(
      `SELECT label, count() AS n FROM submission WHERE status = "accepted" GROUP BY label;`,
    ),
  ]);

  return {
    accepted: accepted?.n ?? 0,
    players: players?.n ?? 0,
    perLabel: perLabel ?? [],
  };
}

export async function getUserDigits(userId: string): Promise<number> {
  const result = await dbOne<{ n: number }>(
    `SELECT count() AS n FROM submission WHERE user = type::record($id) AND status = "accepted" GROUP ALL;`,
    { id: userId },
  );
  return result?.n ?? 0;
}

export async function getUserDigitsToday(userId: string): Promise<number> {
  const result = await dbOne<{ n: number }>(
    `SELECT count() AS n FROM submission
      WHERE user = type::record($id) AND status = "accepted" AND created_at >= time::now() - 1d
      GROUP ALL;`,
    { id: userId },
  );
  return result?.n ?? 0;
}

export async function getUserRank(xp: number): Promise<number> {
  const ahead = await dbOne<{ n: number }>(
    `SELECT count() AS n FROM user WHERE role = "player" AND xp > $xp GROUP ALL;`,
    { xp },
  );
  return (ahead?.n ?? 0) + 1;
}

export async function getLeaderboard(limit = 3): Promise<Pick<UserRecord, "name" | "xp">[]> {
  return dbAll<Pick<UserRecord, "name" | "xp">>(
    `SELECT name, xp FROM user WHERE role = "player" ORDER BY xp DESC LIMIT $limit;`,
    { limit },
  );
}
