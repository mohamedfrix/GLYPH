import { NextResponse } from "next/server";
import { createGuestUser } from "@/lib/users";
import { createSession } from "@/lib/session";

export async function POST() {
  try {
    const user = await createGuestUser();
    await createSession(user.google_sub);
    return NextResponse.json({ user });
  } catch {
    return NextResponse.json({ error: "guest_failed" }, { status: 500 });
  }
}
