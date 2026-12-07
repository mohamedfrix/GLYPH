import { dbAll, dbOne, dbQuery } from "@/lib/db";
import { purgeExpiredModels } from "@/lib/model-ttl";

export type UserRecord = {
  id: string;
  google_sub: string;
  email: string;
  name: string;
  avatar_url: string | null;
  avatar_seed: string | null;
  avatar_config: string | null;
  locale: string | null;
  role: string;
  xp: number;
  streak: number;
  last_day: string | null;
  created_at: string;
};

export type ModelRun = {
  id: string;
  user: string;
  name: string;
  preset: string;
  params: number;
  dataset_size: number;
  accuracy: number;
  created_at: string;
  user_name?: string;
  avatar_seed?: string | null;
};

export type GoogleUserInput = {
  sub: string;
  email: string;
  name: string;
  picture: string | null;
};

const SELECT_USER = `SELECT * FROM user WHERE google_sub = $sub LIMIT 1;`;

export async function getUserBySub(sub: string): Promise<UserRecord | null> {
  return dbOne<UserRecord>(SELECT_USER, { sub });
}

export async function upsertGoogleUser(input: GoogleUserInput): Promise<UserRecord> {
  const existing = await getUserBySub(input.sub);

  const avatarField = input.picture ? "avatar_url = $avatar," : "";

  if (!existing) {
    await dbOne<UserRecord>(
      `CREATE user SET
        google_sub = $sub,
        email = $email,
        name = $name,
        ${avatarField}
        avatar_seed = <string> $avatarSeed,
        role = "player",
        xp = 0,
        streak = 0,
        created_at = time::now();`,
      {
        sub: input.sub,
        email: input.email,
        name: input.name,
        avatar: input.picture,
        avatarSeed: crypto.randomUUID(),
      },
    );
  } else {
    await dbOne<UserRecord>(
      `UPDATE user SET email = $email, name = $name${input.picture ? ", avatar_url = $avatar" : ""}
        WHERE google_sub = $sub;`,
      { sub: input.sub, email: input.email, name: input.name, avatar: input.picture },
    );
  }

  const user = await getUserBySub(input.sub);
  if (!user) throw new Error("Could not create the user");
  return user;
}

function guestName(): string {
  const adjectives = ["Pixel", "Turbo", "Neon", "Cosmic", "Mini", "Clever", "Lucky", "Happy", "Quantum", "Velvet"];
  const animals = ["Fox", "Cat", "Owl", "Panda", "Robot", "Tiger", "Koala", "Bee", "Wolf", "Moth"];
  const adjective = adjectives[Math.floor(Math.random() * adjectives.length)];
  const animal = animals[Math.floor(Math.random() * animals.length)];
  return `${adjective} ${animal} ${Math.floor(100 + Math.random() * 900)}`;
}

export async function createGuestUser(): Promise<UserRecord> {
  const suffix = crypto.randomUUID();
  const sub = `guest:${suffix}`;

  await dbOne<UserRecord>(
    `CREATE user SET
      google_sub = $sub,
      email = $email,
      name = $name,
      avatar_seed = <string> $avatarSeed,
      role = "guest",
      xp = 0,
      streak = 0,
      created_at = time::now();`,
    {
      sub,
      name: guestName(),
      email: `guest+${suffix.slice(0, 8)}@glyph.local`,
      avatarSeed: crypto.randomUUID(),
    },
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
      UPDATE model_run SET user = type::record($new) WHERE user = type::record($old);
      UPDATE user SET xp = xp + $xp, avatar_seed = IF avatar_seed = NONE THEN <string> $seed ELSE avatar_seed END WHERE id = type::record($new);
      DELETE type::record($old);
    COMMIT;`,
    { old: guest.id, new: user.id, xp: guest.xp, seed: guest.avatar_seed ?? crypto.randomUUID() },
  );
}

export async function getPlatformStats(): Promise<{
  accepted: number;
  players: number;
  models: number;
  perLabel: { label: number; n: number }[];
}> {
  await purgeExpiredModels();
  const [accepted, players, models, perLabel] = await Promise.all([
    dbOne<{ n: number }>(`SELECT count() AS n FROM submission WHERE status = "accepted" AND round.mode != "boss" GROUP ALL;`),
    dbOne<{ n: number }>(`SELECT count() AS n FROM user GROUP ALL;`),
    dbOne<{ n: number }>(`SELECT count() AS n FROM model_run WHERE created_at > time::now() - 6h GROUP ALL;`),
    dbAll<{ label: number; n: number }>(
      `SELECT label, count() AS n FROM submission WHERE status = "accepted" AND round.mode != "boss" GROUP BY label;`,
    ),
  ]);

  return {
    accepted: accepted?.n ?? 0,
    players: players?.n ?? 0,
    models: models?.n ?? 0,
    perLabel: perLabel ?? [],
  };
}

export async function getUserDigits(userId: string): Promise<number> {
  const [submission, challenge] = await Promise.all([
    dbOne<{ n: number }>(
      `SELECT count() AS n FROM submission WHERE user = type::record($id) AND status = "accepted" AND round.mode != "boss" GROUP ALL;`,
      { id: userId },
    ),
    dbOne<{ n: number }>(
      `SELECT count() AS n FROM challenge_sample WHERE user = type::record($id) AND status = "accepted" GROUP ALL;`,
      { id: userId },
    ),
  ]);
  return (submission?.n ?? 0) + (challenge?.n ?? 0);
}

export async function getUserDigitsToday(userId: string): Promise<number> {
  const [submission, challenge] = await Promise.all([
    dbOne<{ n: number }>(
      `SELECT count() AS n FROM submission
        WHERE user = type::record($id) AND status = "accepted" AND round.mode != "boss" AND created_at >= time::now() - 1d
        GROUP ALL;`,
      { id: userId },
    ),
    dbOne<{ n: number }>(
      `SELECT count() AS n FROM challenge_sample
        WHERE user = type::record($id) AND status = "accepted" AND created_at >= time::now() - 1d
        GROUP ALL;`,
      { id: userId },
    ),
  ]);
  return (submission?.n ?? 0) + (challenge?.n ?? 0);
}

export async function getUserDatasetCounts(userId: string): Promise<{ label: number; n: number }[]> {
  const [submission, challenge] = await Promise.all([
    dbAll<{ label: number; n: number }>(
      `SELECT label, count() AS n FROM submission
        WHERE user = type::record($id) AND status = "accepted" AND round.mode != "boss"
        GROUP BY label ORDER BY label ASC;`,
      { id: userId },
    ),
    dbAll<{ label: number; n: number }>(
      `SELECT label, count() AS n FROM challenge_sample
        WHERE user = type::record($id) AND status = "accepted"
        GROUP BY label ORDER BY label ASC;`,
      { id: userId },
    ),
  ]);
  const merged = new Map<number, number>();
  for (const row of [...submission, ...challenge]) merged.set(row.label, (merged.get(row.label) ?? 0) + row.n);
  return Array.from(merged.entries())
    .map(([label, n]) => ({ label, n }))
    .sort((a, b) => a.label - b.label);
}

export async function getUserRank(xp: number): Promise<number> {
  if (xp <= 0) return 0;
  const ahead = await dbOne<{ n: number }>(
    `SELECT count() AS n FROM user WHERE xp > $xp GROUP ALL;`,
    { xp },
  );
  return (ahead?.n ?? 0) + 1;
}

export async function getLeaderboard(
  limit = 3,
): Promise<Pick<UserRecord, "id" | "name" | "xp" | "avatar_seed">[]> {
  return dbAll<Pick<UserRecord, "id" | "name" | "xp" | "avatar_seed">>(
    `SELECT id, name, xp, avatar_seed FROM user WHERE xp > 0 ORDER BY xp DESC LIMIT $limit;`,
    { limit },
  );
}

export async function getUserBestModel(userId: string): Promise<ModelRun | null> {
  await purgeExpiredModels();
  return dbOne<ModelRun>(
    `SELECT * FROM model_run
      WHERE user = type::record($id) AND created_at > time::now() - 6h
      ORDER BY accuracy DESC LIMIT 1;`,
    { id: userId },
  );
}

export async function getModelLeaderboard(limit = 10): Promise<ModelRun[]> {
  await purgeExpiredModels();
  return dbAll<ModelRun>(
    `SELECT *, user.name AS user_name, user.avatar_seed AS avatar_seed
      FROM model_run
      WHERE created_at > time::now() - 6h
      ORDER BY accuracy DESC, created_at ASC LIMIT $limit;`,
    { limit },
  );
}

export async function updateAvatar(
  userId: string,
  seed: string,
  config: string,
): Promise<void> {
  await dbOne(
    `UPDATE type::record($id) SET avatar_seed = <string> $seed, avatar_config = $config;`,
    { id: userId, seed, config },
  );
}

export type QuestStatus = { train: boolean; test: boolean };

export async function getQuestStatus(userId: string): Promise<QuestStatus> {
  const rows = await dbAll<{ reason: string }>(
    `SELECT reason FROM xp_event
      WHERE user = type::record($id)
        AND reason IN ["quest_train", "quest_test"]
        AND created_at >= time::now() - 1d;`,
    { id: userId },
  );
  const reasons = new Set(rows.map((row) => row.reason));
  return { train: reasons.has("quest_train"), test: reasons.has("quest_test") };
}

export type DatasetLeaderboardRow = {
  user: string;
  name: string;
  avatar_seed: string | null;
  digits: number;
};

export async function getDatasetLeaderboard(limit = 20): Promise<DatasetLeaderboardRow[]> {
  const [submissionRows, challengeRows] = await Promise.all([
    dbAll<{ user: string; digits: number }>(
      `SELECT user, count() AS digits
        FROM submission WHERE status = "accepted" AND round.mode != "boss" GROUP BY user;`,
    ),
    dbAll<{ user: string; digits: number }>(
      `SELECT user, count() AS digits
        FROM challenge_sample WHERE status = "accepted" GROUP BY user;`,
    ),
  ]);
  const totals = new Map<string, number>();
  for (const row of [...submissionRows, ...challengeRows]) {
    totals.set(row.user, (totals.get(row.user) ?? 0) + Number(row.digits));
  }
  const rows = Array.from(totals.entries())
    .map(([user, digits]) => ({ user, digits }))
    .sort((a, b) => b.digits - a.digits)
    .slice(0, limit);
  if (rows.length === 0) return [];
  const users = await dbAll<{ id: string; name: string; avatar_seed: string | null }>(
    `SELECT id, name, avatar_seed FROM user WHERE id IN $ids;`,
    { ids: rows.map((row) => row.user) },
  );
  const byId = new Map(users.map((user) => [user.id, user]));
  return rows.map((row) => ({
    user: row.user,
    digits: row.digits,
    name: byId.get(row.user)?.name ?? "—",
    avatar_seed: byId.get(row.user)?.avatar_seed ?? null,
  }));
}
