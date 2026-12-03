import Image from "next/image";
import Link from "next/link";

function initials(name: string) {
  return (
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? "")
      .join("") || "G"
  );
}

export default function AppHeader({
  name,
  streak,
}: {
  name: string;
  streak: number;
}) {
  return (
    <header className="app-topbar">
      <Link href="/app" className="app-topbar__logo" aria-label="GLYPH home">
        <Image
          src="/brand/logo/svg/B2-lockup-horizontal-short-onlight.svg"
          alt="GLYPH"
          width={180}
          height={36}
          unoptimized
        />
      </Link>
      <span className="app-topbar__spacer" />
      <span className="app-topbar__streak" title="Day streak">
        <Image src="/icons/flame.svg" alt="" width={18} height={18} unoptimized />
        {streak}
      </span>
      <span className="app-topbar__avatar" aria-label={name}>
        {initials(name)}
      </span>
    </header>
  );
}
