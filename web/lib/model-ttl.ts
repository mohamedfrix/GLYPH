import { dbQuery } from "@/lib/db";

export const MODEL_TTL_HOURS = 6;
export const MIN_BOARD_SAMPLES = 50;

export function modelExpiresAt(createdAt: string): string {
  return new Date(new Date(createdAt).getTime() + MODEL_TTL_HOURS * 60 * 60 * 1000).toISOString();
}

/**
 * Models are intentionally ephemeral. Run this before model reads/writes so
 * expired artifacts and their metadata disappear even without a cron worker.
 */
export async function purgeExpiredModels(): Promise<void> {
  try {
    await dbQuery(
      `DELETE model_artifact WHERE model IN (
          SELECT id FROM model_run WHERE created_at < time::now() - 6h
        );
        DELETE model_run WHERE created_at < time::now() - 6h;`,
    );
  } catch {
    // A failed cleanup must not break reading the current leaderboard.
  }
}
