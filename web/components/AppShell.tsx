"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useCallback } from "react";
import BottomNav from "@/components/BottomNav";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import OnboardingTour from "@/components/OnboardingTour";
import { useT } from "@/components/I18nProvider";

const TITLES: Record<string, string> = {
  "/app": "nav.home",
  "/app/play": "nav.play",
  "/app/trainer": "nav.train",
  "/app/dex": "nav.dex",
  "/app/ranks": "nav.ranks",
  "/app/avatar": "nav.avatar",
  "/app/me": "common.profile",
  "/app/boss": "home.boss",
  "/app/blitz": "home.blitz",
  "/app/challenges": "challenges.title",
  "/app/challenges/the-forgetting": "challenge.forgetting",
  "/app/challenges/the-forgetting/room": "challenge.forgetting",
  "/app/challenges/the-forgetting/prototype": "challenge.forgetting",
  "/app/challenges/the-forgetting/learn/simple": "challenge.forgetting",
  "/app/challenges/the-forgetting/learn/academic": "challenge.forgetting",
  "/app/models": "modelCard.title",
};

function titleKey(pathname: string): string {
  if (pathname.startsWith("/app/result/")) return "result.complete";
  if (pathname.startsWith("/app/models/")) return "modelCard.title";
  return TITLES[pathname] ?? "nav.home";
}

export default function AppShell({
  name,
  avatar,
  streak,
  isGuest,
  children,
}: {
  name: string;
  avatar: string;
  streak: number;
  isGuest: boolean;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const t = useT();
  const stack = useRef<string[]>([]);
  const previous = useRef(pathname);
  const goingBack = useRef(false);
  const title = t(titleKey(pathname));
  const crumb = `${"GLYPH"} / ${title}`;

  useEffect(() => {
    if (previous.current !== pathname) {
      if (goingBack.current) {
        goingBack.current = false;
      } else {
        stack.current.push(previous.current);
        if (stack.current.length > 20) stack.current.shift();
      }
      previous.current = pathname;
    }
  }, [pathname]);

  const back = useCallback(() => {
    if (pathname.startsWith("/app/result/")) {
      router.push("/app");
      return;
    }
    const target = stack.current.pop();
    if (target) goingBack.current = true;
    router.push(target ?? "/app");
  }, [pathname, router]);

  return (
    <div className="app-shell">
      <header className="app-context">
        <button
          type="button"
          className="app-context__back"
          onClick={back}
          aria-label={t("common.back")}
          title={t("common.back")}
        >
          <Image src="/icons/arrow.svg" alt="" width={20} height={20} unoptimized />
        </button>
        <div className="app-context__where">
          <p className="app-context__crumb">{crumb}</p>
          <h1>{title}</h1>
        </div>
        <div className="app-context__actions">
          <LanguageSwitcher compact />
          <span className="app-context__streak" title={t("common.streak")}>
            <Image src="/icons/flame.svg" alt="" width={16} height={16} unoptimized />
            {streak}
          </span>
          <Link href="/app/me" className="app-context__avatar" aria-label={name} title={name}>
            {/* dicebear SVG; plain img avoids the Next image optimizer for an API route */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={avatar} alt="" width={40} height={40} />
          </Link>
        </div>
      </header>
      <div className="app-shell__body">{children}</div>
      <BottomNav isGuest={isGuest} />
      <OnboardingTour />
    </div>
  );
}
