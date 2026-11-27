"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Download, Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { KnotMark } from "@/components/knot-mark";
import PillNav from "@/components/pill-nav";
import { useI18n } from "@/lib/i18n";
import { navItems, site } from "@/lib/site";

export function Navbar() {
  const { t, locale, setLocale } = useI18n();
  const { resolvedTheme, setTheme } = useTheme();
  const [active, setActive] = useState("home");
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  useEffect(() => {
    const sections = navItems
      .map((item) => document.getElementById(item.id))
      .filter((el): el is HTMLElement => Boolean(el));

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (visible?.target.id) setActive(visible.target.id);
      },
      { rootMargin: "-40% 0px -45% 0px", threshold: [0.1, 0.25, 0.5] },
    );

    sections.forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, []);

  const light = !mounted || resolvedTheme !== "dark";

  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-50">
      <div className="pointer-events-auto mx-auto flex h-[4.5rem] max-w-6xl items-center gap-3 px-4 sm:px-6 lg:px-8">
        <div className="min-w-0 flex-1">
          <PillNav
            className="site-pill"
            logo={<KnotMark className="h-full w-full" priority />}
            logoAlt={site.shortName}
            logoHref="#home"
            items={navItems.map((item) => ({
              label: t.nav[item.id],
              href: item.href,
            }))}
            activeHref={`#${active}`}
            theme={light ? "light" : "dark"}
            layout="split"
            itemStyle="plain"
            hoverEffect="fill"
            indicator="dot"
            surface="glass"
            size="sm"
            ariaLabel={locale === "es" ? "Principal" : "Main"}
          />
        </div>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={() => setLocale(locale === "en" ? "es" : "en")}
            className="cursor-pointer rounded-full border border-line px-2 py-1 font-mono text-[11px] text-muted hover:text-lime-text sm:px-2.5"
            aria-label="Toggle language"
          >
            {locale === "en" ? "ES" : "EN"}
          </button>
          <button
            type="button"
            onClick={() =>
              setTheme(resolvedTheme === "dark" ? "light" : "dark")
            }
            className="cursor-pointer rounded-full border border-line p-2 text-muted hover:text-lime-text"
            aria-label="Toggle theme"
          >
            {mounted && resolvedTheme === "light" ? (
              <Moon className="h-4 w-4" />
            ) : (
              <Sun className="h-4 w-4" />
            )}
          </button>
          <Link href="/vault" className="vault-nav-btn inline-flex items-center rounded-full bg-lime px-3 py-1.5 text-sm font-semibold text-[#141714] transition duration-500 hover:brightness-110">
            {t.nav.vault}
          </Link>
          <a
            href={site.resume}
            download={site.resumeFileName}
            aria-label={t.nav.resume}
            className="inline-flex items-center gap-2 rounded-full border border-lime/40 p-2 text-sm text-ink hover:bg-lime hover:text-[#141714] lg:px-3 lg:py-1.5"
          >
            <span className="hidden lg:inline">{t.nav.resume}</span>
            <Download className="h-3.5 w-3.5" />
          </a>
        </div>
      </div>
    </header>
  );
}
