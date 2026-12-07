"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useT } from "@/components/I18nProvider";

const items = [
  { href: "/app", key: "nav.home", icon: "/icons/home.svg" },
  { href: "/app/play", key: "nav.play", icon: "/icons/play.svg" },
  { href: "/app/trainer", key: "nav.train", icon: "/icons/bolt.svg" },
  { href: "/app/dex", key: "nav.dex", icon: "/icons/dex.svg" },
  { href: "/app/ranks", key: "nav.ranks", icon: "/icons/ranks.svg" },
];

export default function BottomNav({ isGuest = false }: { isGuest?: boolean }) {
  const pathname = usePathname();
  const t = useT();
  return (
    <nav className="bottomnav" aria-label="Main">
      {items.map((item) => {
        const active =
          item.href === "/app"
            ? pathname === "/app"
            : item.href === "/app/play"
              ? pathname.startsWith("/app/play") || pathname.startsWith("/app/result")
              : pathname.startsWith(item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className="bottomnav__item"
            data-tour={item.key === "nav.play" ? "nav-play" : item.key === "nav.train" ? "nav-trainer" : undefined}
          >
            <span className="bottomnav__icon">
              <Image src={item.icon} alt="" width={24} height={24} unoptimized />
            </span>
            <span>{t(item.key)}</span>
          </Link>
        );
      })}
      {isGuest ? <span className="sr-only">{t("common.guest")}</span> : null}
    </nav>
  );
}
