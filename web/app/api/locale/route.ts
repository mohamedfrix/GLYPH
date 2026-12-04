import { NextResponse } from "next/server";
import { z } from "zod";
import { LOCALE_COOKIE, locales } from "@/lib/i18n";
import { readSession } from "@/lib/session";
import { dbOne } from "@/lib/db";

const schema = z.object({ locale: z.enum(locales) });

export async function POST(request: Request) {
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "invalid_locale" }, { status: 400 });

  const { locale } = parsed.data;
  const response = NextResponse.json({ ok: true, locale });
  response.cookies.set(LOCALE_COOKIE, locale, {
    httpOnly: false,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
  });

  const session = await readSession();
  if (session) {
    try {
      await dbOne(`UPDATE user SET locale = $locale WHERE google_sub = $sub;`, {
        locale,
        sub: session.sub,
      });
    } catch {
      // Locale is a preference; don't block the page on a DB hiccup.
    }
  }

  return response;
}
