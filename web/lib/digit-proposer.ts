import { dbAll } from "@/lib/db";

export type DigitReason = "new" | "deficit" | "personal_gap" | "coverage" | "random";
export type DigitPrompt = { digit: number; reason: DigitReason };

export type ChallengePlan = {
  digits: [number, number, number, number];
  oldPair: [number, number];
  newPair: [number, number];
  reasons: DigitReason[];
  trainPerClass: number;
  testPerClass: number;
  totalImages: number;
};

type Counts = { global: Map<number, number>; personal: Map<number, number>; mean: number };

const VALIDATED_CHALLENGE_QUADRUPLES: [number, number, number, number][] = [
  [0, 1, 2, 3],
  [4, 5, 6, 7],
  [0, 2, 5, 8],
];

function sum(counts: Map<number, number>): number {
  let total = 0;
  for (const value of counts.values()) total += value;
  return total;
}

function pickWeighted(weights: number[]): number {
  const total = weights.reduce((value, weight) => value + Math.max(0, weight), 0);
  let point = Math.random() * total;
  for (let i = 0; i < weights.length; i += 1) {
    point -= Math.max(0, weights[i]);
    if (point <= 0) return i;
  }
  return weights.length - 1;
}

/**
 * Global data distribution stays server-side. Challenge samples count as
 * player data too, so a challenge drawing improves both the personal dataset
 * and the global balance.
 */
export async function getDigitStats(userId: string): Promise<Counts> {
  const [globalSubmissions, globalChallenge, personalSubmissions, personalChallenge] = await Promise.all([
    dbAll<{ label: number; n: number }>(
      `SELECT label, count() AS n FROM submission
        WHERE status = "accepted" GROUP BY label;`,
    ),
    dbAll<{ label: number; n: number }>(
      `SELECT label, count() AS n FROM challenge_sample
        WHERE status = "accepted" GROUP BY label;`,
    ),
    dbAll<{ label: number; n: number }>(
      `SELECT label, count() AS n FROM submission
        WHERE user = type::record($id) AND status = "accepted" GROUP BY label;`,
      { id: userId },
    ),
    dbAll<{ label: number; n: number }>(
      `SELECT label, count() AS n FROM challenge_sample
        WHERE user = type::record($id) AND status = "accepted" GROUP BY label;`,
      { id: userId },
    ),
  ]);

  const global = new Map<number, number>();
  const personal = new Map<number, number>();
  for (const row of [...globalSubmissions, ...globalChallenge]) {
    global.set(row.label, (global.get(row.label) ?? 0) + row.n);
  }
  for (const row of [...personalSubmissions, ...personalChallenge]) {
    personal.set(row.label, (personal.get(row.label) ?? 0) + row.n);
  }
  const total = sum(global);
  return { global, personal, mean: total / 10 };
}

function deficit(stats: Counts, digit: number): number {
  return Math.max(0, stats.mean - (stats.global.get(digit) ?? 0));
}

function personalGap(stats: Counts, digit: number): number {
  return Math.max(0, 4 - (stats.personal.get(digit) ?? 0));
}

export async function planClassic(userId: string, count = 10): Promise<DigitPrompt[]> {
  const stats = await getDigitStats(userId);
  const used = new Map<number, number>();
  const prompts: DigitPrompt[] = [];

  while (prompts.length < count) {
    const distinct = new Set(prompts.map((item) => item.digit)).size;
    const weights = Array.from({ length: 10 }, (_, digit) => {
      const repeat = used.get(digit) ?? 0;
      const coverage = (stats.personal.get(digit) ?? 0) === 0 ? 1.5 : 0;
      const repeatPenalty = repeat >= 2 ? 0 : repeat === 1 ? 0.55 : 1;
      return (
        (1 + (deficit(stats, digit) / Math.max(1, stats.mean)) * 5.5 + personalGap(stats, digit) * 0.35 + coverage) *
        repeatPenalty
      );
    });

    let digit = pickWeighted(weights);
    if (prompts.length < 6 && distinct < 6 && used.has(digit)) {
      const unused = Array.from({ length: 10 }, (_, value) => value).filter(
        (value) => !used.has(value) && (stats.personal.get(value) ?? 0) === 0,
      );
      if (unused.length > 0) digit = unused[Math.floor(Math.random() * unused.length)];
    }
    if ((used.get(digit) ?? 0) >= 2) {
      const alternatives = Array.from({ length: 10 }, (_, value) => value).filter(
        (value) => (used.get(value) ?? 0) < 2,
      );
      if (alternatives.length > 0) digit = alternatives[Math.floor(Math.random() * alternatives.length)];
    }

    const reason: DigitReason =
      (stats.personal.get(digit) ?? 0) === 0
        ? "new"
        : deficit(stats, digit) > 0
          ? "deficit"
          : "random";
    prompts.push({ digit, reason });
    used.set(digit, (used.get(digit) ?? 0) + 1);
  }
  return prompts;
}

export async function planBlitz(userId: string): Promise<DigitPrompt[]> {
  const stats = await getDigitStats(userId);
  const ranked = Array.from({ length: 10 }, (_, digit) => ({
    digit,
    score:
      deficit(stats, digit) / Math.max(1, stats.mean) +
      personalGap(stats, digit) * 0.2 +
      ((stats.personal.get(digit) ?? 0) === 0 ? 0.6 : 0),
  })).sort((a, b) => b.score - a.score);

  return ranked.slice(0, 6).map((row, index) => ({
    digit: row.digit,
    reason: index < 4 ? "deficit" : "coverage",
  }));
}

export async function planChallenge(
  userId: string,
  options: { trainPerClass?: number; testPerClass?: number } = {},
): Promise<ChallengePlan> {
  const stats = await getDigitStats(userId);
  const trainPerClass = options.trainPerClass ?? 15;
  const testPerClass = options.testPerClass ?? 5;

  const [last] = await dbAll<{ digits: number[] }>(
    `SELECT digits FROM challenge_run
      WHERE user = type::record($id) AND challenge = "the-forgetting"
      ORDER BY created_at DESC LIMIT 1;`,
    { id: userId },
  );

  const scored = VALIDATED_CHALLENGE_QUADRUPLES.map((digits) => {
    const balance =
      digits.reduce((total, digit) => total + deficit(stats, digit), 0) / Math.max(1, stats.mean);
    const personal =
      digits.reduce((total, digit) => total + personalGap(stats, digit), 0) / 4;
    const repeated = last?.digits?.length === 4 && digits.every((digit, index) => digit === last.digits[index]);
    return {
      digits,
      score: balance * 1.0 + personal * 0.35 - (repeated ? 0.8 : 0),
    };
  }).sort((a, b) => b.score - a.score);

  const sameScore = scored.filter((candidate) => Math.abs(candidate.score - scored[0].score) < 0.001);
  const chosen = sameScore[Math.floor(Math.random() * sameScore.length)] ?? scored[0];
  const digits = chosen?.digits ?? [0, 1, 2, 3];

  return {
    digits,
    oldPair: [digits[0], digits[1]],
    newPair: [digits[2], digits[3]],
    reasons: ["deficit", "deficit", "deficit", "coverage"],
    trainPerClass,
    testPerClass,
    totalImages: (trainPerClass + testPerClass) * 4,
  };
}

export function isAllowedChallengeDigits(value: unknown): value is [number, number, number, number] {
  if (!Array.isArray(value) || value.length !== 4) return false;
  if (!value.every((digit) => Number.isInteger(digit) && digit >= 0 && digit <= 9)) return false;
  if (new Set(value).size !== 4) return false;
  return VALIDATED_CHALLENGE_QUADRUPLES.some((candidate) =>
    candidate.every((digit, index) => digit === value[index]),
  );
}
