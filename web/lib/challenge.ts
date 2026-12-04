import { dbAll } from "@/lib/db";

export type ChallengeReason = "new" | "curious" | "daily" | "random";
export type ChallengeDigit = { digit: number; reason: ChallengeReason };

function weightedPick(weights: number[]): number {
  const total = weights.reduce((sum, weight) => sum + weight, 0);
  let value = Math.random() * total;
  for (let i = 0; i < weights.length; i += 1) {
    value -= weights[i];
    if (value <= 0) return i;
  }
  return weights.length - 1;
}

/**
 * Pick the next round's digits from global gaps and the player's own gaps.
 * The reason is for the server/client copy; raw counts never leave the server.
 */
export async function getChallengePlan(userId: string, count = 10): Promise<ChallengeDigit[]> {
  const [globalRows, userRows] = await Promise.all([
    dbAll<{ label: number; n: number }>(
      `SELECT label, count() AS n FROM submission WHERE status = "accepted" GROUP BY label;`,
    ),
    dbAll<{ label: number; n: number }>(
      `SELECT label, count() AS n FROM submission
        WHERE user = type::record($id) AND status = "accepted" GROUP BY label;`,
      { id: userId },
    ),
  ]);

  const globalCounts = new Map(globalRows.map((row) => [row.label, row.n]));
  const userCounts = new Map(userRows.map((row) => [row.label, row.n]));
  const totalGlobal = globalRows.reduce((sum, row) => sum + row.n, 0);

  const plan: ChallengeDigit[] = [];
  const used = new Map<number, number>();

  while (plan.length < count) {
    const distinct = new Set(plan.map((item) => item.digit)).size;
    const weights = Array.from({ length: 10 }, (_, digit) => {
      const global = globalCounts.get(digit) ?? 0;
      const personal = userCounts.get(digit) ?? 0;
      const globalGap = Math.max(0, (totalGlobal / 10) - global);
      const personalGap = Math.max(0, 4 - personal);
      const recentPenalty = (used.get(digit) ?? 0) > 1 ? 0.15 : 1;
      // Always keep a floor so a class can still appear; the game needs coverage,
      // but the player should feel a deliberate, character-level prompt.
      return (1 + globalGap * 0.7 + personalGap * 1.4) * recentPenalty;
    });

    let digit = weightedPick(weights);
    if (plan.length < 6 && distinct < 5 && used.has(digit)) {
      const unused = Array.from({ length: 10 }, (_, d) => d).filter((d) => !used.has(d) && (userCounts.get(d) ?? 0) === 0);
      if (unused.length > 0) digit = unused[Math.floor(Math.random() * unused.length)];
    }
    if ((used.get(digit) ?? 0) >= 3) {
      const alternatives = Array.from({ length: 10 }, (_, d) => d).filter((d) => (used.get(d) ?? 0) < 3);
      if (alternatives.length > 0) digit = alternatives[Math.floor(Math.random() * alternatives.length)];
    }

    const personal = userCounts.get(digit) ?? 0;
    const global = globalCounts.get(digit) ?? 0;
    const reason: ChallengeReason =
      personal === 0 ? "new" : global < totalGlobal / 10 ? "curious" : personal < 3 ? "new" : "random";

    plan.push({ digit, reason });
    used.set(digit, (used.get(digit) ?? 0) + 1);
  }

  return plan;
}
