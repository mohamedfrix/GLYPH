import Image from "next/image";
import Link from "next/link";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import { getT } from "@/lib/i18n-server";

export default async function AppHeader({
  name,
  streak,
  avatar,
}: {
  name: string;
  streak: number;
  avatar: string;
}) {
  const { t } = await getT();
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
      <LanguageSwitcher compact />
      <span className="app-topbar__streak" title={t("common.streak")}>
        <Image src="/icons/flame.svg" alt="" width={18} height={18} unoptimized />
        {streak}
      </span>
      <Link href="/app/avatar" className="app-topbar__avatar" aria-label={name} title={name}>
        <img src={avatar} alt="" width={44} height={44} />
      </Link>
    </header>
  );
}
