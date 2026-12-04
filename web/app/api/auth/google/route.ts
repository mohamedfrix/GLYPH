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

  let stage = "verify";
  try {
    const profile = await verifyGoogleCredential(parsed.data.credential);
    stage = "session";
    const previousSession = await readSession();
    const previousUser = previousSession ? await getUserBySub(previousSession.sub) : null;

    stage = "upsert";
    const user = await upsertGoogleUser(profile);
    if (previousUser?.role === "guest") {
      stage = "merge";
      try {
        await mergeGuestIntoUser(previousUser, user);
      } catch (mergeError) {
        // A failed merge must not block sign-in. Keep the Google account and
        // let the player re-open their data; log the real cause for follow-up.
        console.error(
          "guest_merge_failed",
          mergeError instanceof Error ? mergeError.message : "unknown error",
        );
      }
    }

    stage = "read";
    const merged = (await getUserBySub(profile.sub)) ?? user;
    stage = "session-create";
    await createSession(profile.sub);

    return NextResponse.json({ user: merged });
  } catch (error) {
    console.error(
      "google_signin_failed",
      stage,
      error instanceof Error ? error.message : "unknown error",
    );
    return NextResponse.json({ error: "google_signin_failed" }, { status: 401 });
  }
}
