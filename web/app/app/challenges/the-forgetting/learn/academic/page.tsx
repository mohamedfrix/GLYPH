import { connection } from "next/server";
import ChallengeLearn from "@/components/ChallengeLearn";
import { getT } from "@/lib/i18n-server";
import { planFromSearchParams } from "@/lib/challenge-learn-plan";

export const instant = false;

export default async function AcademicExplanationPage({
  searchParams,
}: {
  searchParams: Promise<{ digits?: string; old?: string; new?: string }>;
}) {
  await connection();
  const { locale } = await getT();
  const plan = planFromSearchParams(await searchParams);
  return <ChallengeLearn kind="academic" locale={locale} plan={plan} />;
}
