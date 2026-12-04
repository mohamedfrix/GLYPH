import { NextResponse } from "next/server";
import { z } from "zod";
import { verifyGoogleCredential } from "@/lib/google";
import { getUserBySub, mergeGuestIntoUser, upsertGoogleUser } from "@/lib/users";
import { createSession, readSession } from "@/lib/session";

const bodySchema = z.object({
  credential: z.string().min(40),
});

export async function POST(request: Request) {
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "invalid_request" }, { status: 400 });
  }

  try {
    const profile = await verifyGoogleCredential(parsed.data.credential);
    const previousSession = await readSession();
    const previousUser = previousSession ? await getUserBySub(previousSession.sub) : null;

    const user = await upsertGoogleUser(profile);
    if (previousUser?.role === "guest") {
      await mergeGuestIntoUser(previousUser, user);
    }

    const merged = (await getUserBySub(profile.sub)) ?? user;
    await createSession(profile.sub);

    return NextResponse.json({ user: merged });
  } catch (error) {
    console.error(
      "google_signin_failed",
      error instanceof Error ? error.message : "unknown error",
    );
    return NextResponse.json({ error: "google_signin_failed" }, { status: 401 });
  }
}
