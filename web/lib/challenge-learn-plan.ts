export type LearnPlan = {
  digits: number[];
  oldPair: number[];
  newPair: number[];
};

function pair(value: string | string[] | undefined): [number, number] | null {
  if (typeof value !== "string") return null;
  const parts = value.split(",").map((item) => Number(item.trim()));
  if (parts.length !== 2 || parts.some((item) => !Number.isInteger(item) || item < 0 || item > 9)) return null;
  if (parts[0] === parts[1]) return null;
  return [parts[0], parts[1]];
}

export function planFromSearchParams(params: {
  digits?: string | string[];
  old?: string | string[];
  new?: string | string[];
}): LearnPlan | undefined {
  const oldPair = pair(params.old);
  const newPair = pair(params.new);
  if (!oldPair || !newPair) return undefined;
  const digits = [...oldPair, ...newPair];
  if (new Set(digits).size !== 4) return undefined;
  return { digits, oldPair, newPair };
}

export function learnPlanQuery(plan: LearnPlan): string {
  const query = new URLSearchParams({
    digits: plan.digits.join(","),
    old: plan.oldPair.join(","),
    new: plan.newPair.join(","),
  });
  return `?${query.toString()}`;
}

/** Replace the canonical teaching example 0/1 → 2/3 with the player's plan. */
export function withLearnPlan(text: string, plan?: LearnPlan): string {
  if (!plan || !plan.digits.some((digit) => digit !== 0)) return text;
  const [a, b] = plan.oldPair;
  const [c, d] = plan.newPair;
  const replacements: [string, string][] = [
    ["{0,1}", `{${a},${b}}`],
    ["{2,3}", `{${c},${d}}`],
    ["0 and 1", `${a} and ${b}`],
    ["2 and 3", `${c} and ${d}`],
    ["0 or 1", `${a} or ${b}`],
    ["0 et 1", `${a} et ${b}`],
    ["2 et 3", `${c} et ${d}`],
    ["0 ou 1", `${a} ou ${b}`],
    ["0 و1", `${a} و${b}`],
    ["2 و3", `${c} و${d}`],
    ["0 أو 1", `${a} أو ${b}`],
    ["0/1", `${a}/${b}`],
    ["2/3", `${c}/${d}`],
  ];
  return replacements.reduce((value, [from, to]) => value.split(from).join(to), text);
}
