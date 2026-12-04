import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { createGuestUser } from "@/lib/users";
import { createSession } from "@/lib/session";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const kiosk = url.searchParams.get("kiosk") === "1";

  // Crawlers and link previews must not create guest rows. Real visitors reach
  // /start by pressing the Play button, not by being redirected here.
  const userAgent = request.headers.get("user-agent") ?? "";
  if (/bot|crawler|spider|slurp|bingpreview|facebookexternalhit|whatsapp/i.test(userAgent)) {
    return NextResponse.redirect(new URL("/", request.url));
  }

  try {
    const user = await createGuestUser();
    await createSession(user.google_sub);
    const store = await cookies();
    store.set("glyph_session_type", kiosk ? "kiosk" : "home", {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24,
    });
    return NextResponse.redirect(new URL(kiosk ? "/app?kiosk=1" : "/app", request.url));
  } catch {
    return NextResponse.redirect(new URL("/auth", request.url));
  }
}
