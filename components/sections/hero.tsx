"use client";

import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import dynamic from "next/dynamic";
import { useTheme } from "next-themes";
import { ArrowRight, Mouse } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { HERO_SCROLL_VH, layerSkills, systemLayers } from "@/lib/site";
import {
  motionStore,
  setHeroProgress,
  setPointer,
} from "@/lib/motion-store";
import { cn } from "@/lib/utils";

const HeroCanvas = dynamic(
  () => import("@/components/scene/hero-canvas").then((mod) => mod.HeroCanvas),
  { ssr: false, loading: () => null },
);

function layerMotion(offset: number, reduced: boolean) {
  const onstage = Math.abs(offset) <= 1;
  return {
    opacity: onstage ? 1 : 0,
    transform: reduced ? "none" : `translate3d(0, ${offset * 100}%, 0)`,
    transition: reduced
      ? "opacity 160ms linear"
      : onstage
        ? "transform 720ms cubic-bezier(0.16, 1, 0.3, 1), opacity 180ms linear"
        : "none",
  };
}

function HeroActions() {
  const { t } = useI18n();

  return (
    <div className="mt-8 flex max-w-xl flex-col items-stretch gap-3 sm:mt-9 sm:flex-row sm:flex-wrap sm:items-center sm:gap-4">
      <a
        href="#projects"
        className="inline-flex items-center justify-center gap-2 rounded-full bg-lime px-5 py-3 text-sm font-semibold text-[#141714] transition hover:brightness-110"
      >
        {t.hero.ctaPrimary}
        <ArrowRight className="h-4 w-4" />
      </a>
      <a
        href="#contact"
        className="inline-flex items-center justify-center gap-2 rounded-full border border-line bg-bg-elevated/80 px-5 py-3 text-sm font-medium text-ink transition hover:border-violet/60 hover:text-violet"
      >
        {t.hero.ctaSecondary}
        <ArrowRight className="h-4 w-4" />
      </a>
    </div>
  );
}

function HeroSlider({ reduced }: { reduced: boolean }) {
  const { t, locale } = useI18n();
  const scrollerRef = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const [width, setWidth] = useState(0);
  const [drag, setDrag] = useState(0);
  const [dragging, setDragging] = useState(false);
  const dragRef = useRef(0);
  const gesture = useRef({ x: 0, y: 0, axis: null as "x" | "y" | null, active: false });
  const paused = useRef(false);
  const count = systemLayers.length;

  const setDragPx = (value: number) => {
    dragRef.current = value;
    setDrag(value);
  };

  const go = (next: number) => {
    setIndex(((next % count) + count) % count);
  };

  useLayoutEffect(() => {
    const el = scrollerRef.current;
    if (!el) return;
    const measure = () => setWidth(el.clientWidth);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (reduced) return;
    const id = window.setInterval(() => {
      if (paused.current || document.hidden) return;
      setIndex((current) => (current + 1) % count);
    }, 4200);
    return () => window.clearInterval(id);
  }, [count, reduced]);

  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    gesture.current = { x: event.clientX, y: event.clientY, axis: null, active: true };
    paused.current = true;
  };

  const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!gesture.current.active) return;
    const dx = event.clientX - gesture.current.x;
    const dy = event.clientY - gesture.current.y;
    if (!gesture.current.axis) {
      if (Math.hypot(dx, dy) < 8) return;
      gesture.current.axis = Math.abs(dx) > Math.abs(dy) ? "x" : "y";
      if (gesture.current.axis === "x") {
        setDragging(true);
        try {
          event.currentTarget.setPointerCapture(event.pointerId);
        } catch {
          /* Pointer capture needs a real pointer; the swipe still follows the move. */
        }
      }
    }
    if (gesture.current.axis !== "x") return;
    setDragPx(dx);
  };

  const endGesture = () => {
    if (!gesture.current.active) return;
    const dx = dragRef.current;
    gesture.current.active = false;
    gesture.current.axis = null;
    paused.current = false;
    setDragging(false);
    if (dx <= -48) go(index + 1);
    else if (dx >= 48) go(index - 1);
    setDragPx(0);
  };

  return (
    <div
      className="max-w-xl"
      role="region"
      aria-roledescription="carousel"
      aria-label={locale === "es" ? "Capas del sistema" : "System layers"}
      onKeyDown={(event) => {
        if (event.key === "ArrowRight") go(index + 1);
        if (event.key === "ArrowLeft") go(index - 1);
      }}
    >
      <h1 className="sr-only">
        {t.hero.headlines[systemLayers[index]].line1} {t.hero.headlines[systemLayers[index]].line2}
      </h1>
      <div
        ref={scrollerRef}
        className="cursor-grab touch-pan-y select-none overflow-hidden active:cursor-grabbing"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endGesture}
        onPointerCancel={endGesture}
      >
        <div
          className="flex w-max will-change-transform"
          style={{
            transform: `translate3d(${-index * width + drag}px, 0, 0)`,
            transition: dragging || reduced ? "none" : "transform 560ms cubic-bezier(0.16, 1, 0.3, 1)",
          }}
        >
          {systemLayers.map((layer, layerIndex) => (
            <div
              key={layer}
              className="shrink-0"
              style={{ width: width || "100%" }}
              aria-hidden={layerIndex !== index}
            >
              <p
                className={cn(
                  "display max-w-[12ch] font-semibold tracking-tight text-ink text-[clamp(2.35rem,9vw,4.75rem)]",
                  locale === "es" ? "leading-[1.08]" : "leading-[0.96]",
                )}
              >
                {t.hero.headlines[layer].line1}
                <span className="mt-1 block max-w-full bg-gradient-to-r from-lime via-violet to-pop bg-clip-text pr-[0.12em] pb-[0.08em] text-transparent">
                  {t.hero.headlines[layer].line2}
                </span>
              </p>
              <p className="kicker mt-6 mb-3">
                {String(layerIndex + 1).padStart(2, "0")} — {t.hero.layers[layer]}
              </p>
              <p className="max-w-md text-base leading-7 text-muted">{t.hero.layerStories[layer]}</p>
              <div className="mt-4 flex flex-wrap content-start items-start gap-2">
                {layerSkills[layer].map((skill) => (
                  <span
                    key={skill}
                    className="inline-flex h-fit items-center self-start rounded-full border border-line bg-bg-elevated/70 px-2.5 py-1 font-mono text-[10px] leading-none text-muted"
                  >
                    {skill}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="mt-6 flex items-center gap-2">
        {systemLayers.map((layer, layerIndex) => (
          <button
            key={layer}
            type="button"
            aria-label={t.hero.layers[layer]}
            aria-current={layerIndex === index ? "true" : undefined}
            onClick={() => go(layerIndex)}
            className={cn(
              "h-1.5 cursor-pointer rounded-full transition-all duration-300",
              layerIndex === index ? "w-6 bg-lime" : "w-1.5 bg-muted/40",
            )}
          />
        ))}
      </div>
    </div>
  );
}

function scrollHeroToLayer(index: number) {
  const el = document.getElementById("home");
  if (!el) return;
  const total = Math.max(1, el.offsetHeight - window.innerHeight);
  const y = el.offsetTop + ((index + 0.12) / systemLayers.length) * total;
  window.scrollTo({
    top: y,
    behavior: motionStore.reducedMotion ? "auto" : "smooth",
  });
}

function LayerRail() {
  const { t } = useI18n();
  const railRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const hoveredRef = useRef<number | null>(null);
  const [progress, setProgress] = useState(0);
  const [hovered, setHovered] = useState<number | null>(null);

  const activeIndex = Math.min(3, Math.floor(progress * 4));
  const shownIndex = hovered ?? activeIndex;
  hoveredRef.current = hovered;

  useEffect(() => {
    let frame = 0;
    let lastProgress = -1;
    const tick = () => {
      const next = motionStore.heroProgress;
      if (Math.abs(next - lastProgress) > 0.01) {
        lastProgress = next;
        setProgress(next);
      }

      const reduced = motionStore.reducedMotion;
      const mx = reduced ? 0 : motionStore.mouseX;
      const my = reduced ? 0 : motionStore.mouseY;
      const layer = hoveredRef.current ?? Math.min(3, Math.floor(next * 4));

      const rail = railRef.current;
      if (rail) {
        rail.style.transform = `translate3d(${mx * 14}px, ${my * 10 - next * 36}px, 0)`;
      }
      itemRefs.current.forEach((item, index) => {
        if (!item) return;
        const depth = (index - 1.5) * 8;
        const activeShift = (index - layer) * 4;
        item.style.transform = `translate3d(${mx * depth}px, ${my * depth * 0.4 + activeShift}px, 0)`;
      });

      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, []);

  return (
    <aside className="absolute right-5 top-1/2 z-20 hidden -translate-y-1/2 lg:block">
      <div ref={railRef} className="flex flex-col items-end gap-4 will-change-transform">
        <span className="font-mono text-[10px] text-lime-text">
          {String(activeIndex + 1).padStart(2, "0")}
        </span>
        <div className="relative h-28 w-px bg-line">
          <div
            className="absolute top-0 right-0 w-px bg-lime"
            style={{ height: `${Math.max(8, progress * 100)}%` }}
          />
        </div>

        <ul className="space-y-2 text-right" onMouseLeave={() => setHovered(null)}>
          {systemLayers.map((layer, index) => (
            <li key={layer}>
              <button
                type="button"
                ref={(node) => {
                  itemRefs.current[index] = node;
                }}
                onMouseEnter={() => setHovered(index)}
                onClick={() => scrollHeroToLayer(index)}
                className={cn(
                  "block w-full cursor-pointer text-right font-mono text-[10px] uppercase tracking-[0.18em] transition-colors duration-300 will-change-transform",
                  shownIndex === index ? "text-lime-text" : "text-muted/70 hover:text-ink",
                )}
              >
                {t.hero.layers[layer]}
              </button>
            </li>
          ))}
        </ul>
      </div>
    </aside>
  );
}

export function Hero() {
  const { t, locale } = useI18n();
  const { resolvedTheme } = useTheme();
  const pinRef = useRef<HTMLElement>(null);
  const canvasShiftRef = useRef<HTMLDivElement>(null);
  const copyRef = useRef<HTMLDivElement>(null);
  const [showCanvas, setShowCanvas] = useState(false);
  const [lite, setLite] = useState(true);
  const [reduced, setReduced] = useState(false);
  const [progress, setProgress] = useState(0);

  const isDark = resolvedTheme !== "light";
  const activeIndex = Math.min(3, Math.floor(progress * 4));

  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 1024px)");
    const reducedMq = window.matchMedia("(prefers-reduced-motion: reduce)");

    const sync = () => {
      const prefersReduced = reducedMq.matches;
      setReduced(prefersReduced);
      setShowCanvas(desktop.matches);
      setLite(
        !desktop.matches ||
          (navigator.hardwareConcurrency ?? 8) <= 4 ||
          prefersReduced,
      );
      motionStore.reducedMotion = prefersReduced;
    };

    sync();
    desktop.addEventListener("change", sync);
    reducedMq.addEventListener("change", sync);
    return () => {
      desktop.removeEventListener("change", sync);
      reducedMq.removeEventListener("change", sync);
    };
  }, []);

  useEffect(() => {
    const onMove = (event: PointerEvent) => {
      if (window.innerWidth < 1024) return;
      setPointer(
        (event.clientX / window.innerWidth) * 2 - 1,
        (event.clientY / window.innerHeight) * -2 + 1,
      );
    };

    const measure = () => {
      const el = pinRef.current;
      if (!el) return;
      const total = Math.max(1, el.offsetHeight - window.innerHeight);
      const next = Math.min(1, Math.max(0, -el.getBoundingClientRect().top / total));
      setHeroProgress(next);
    };

    let frame = 0;
    let last = -1;
    const tick = () => {
      const p = motionStore.heroProgress;
      if (Math.abs(p - last) > 0.008) {
        last = p;
        setProgress(p);
      }

      if (!motionStore.reducedMotion) {
        const canvas = canvasShiftRef.current;
        if (canvas) {
          canvas.style.transform = `translate3d(0, ${p * 48}px, 0) scale(${1 + p * 0.06})`;
        }
        const copy = copyRef.current;
        if (copy) {
          copy.style.transform = `translate3d(0, ${p * -42}px, 0)`;
        }
      }

      frame = requestAnimationFrame(tick);
    };

    measure();
    frame = requestAnimationFrame(tick);
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("scroll", measure, { passive: true });
    window.addEventListener("resize", measure);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("scroll", measure);
      window.removeEventListener("resize", measure);
    };
  }, []);

  return (
    <section
      id="home"
      ref={pinRef}
      className="relative bg-bg lg:h-[var(--hero-scroll)]"
      style={{ ["--hero-scroll" as string]: `${HERO_SCROLL_VH}vh` }}
    >
      <div className="relative min-h-dvh overflow-hidden grain-panel lg:sticky lg:top-0 lg:h-dvh">
        <div
          ref={canvasShiftRef}
          className="pointer-events-none absolute inset-y-0 right-[-4%] z-0 hidden w-[62%] origin-center will-change-transform lg:block"
        >
          {showCanvas ? (
            <div className="absolute inset-0">
              <HeroCanvas isDark={isDark} lite={lite} />
            </div>
          ) : null}
          <div className="absolute inset-0 bg-gradient-to-r from-bg from-0% via-bg/55 via-28% to-transparent to-55%" />
          <div className="absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-bg to-transparent" />
        </div>

        <div className="relative z-10 mx-auto flex min-h-dvh w-full max-w-6xl flex-col justify-center px-5 pb-20 pt-24 sm:px-6 sm:pb-16 sm:pt-28 lg:h-full lg:px-8">
          <div className="lg:hidden">
            <p className="mb-5 flex max-w-[18rem] items-center gap-3 font-mono text-[10px] uppercase tracking-[0.18em] text-muted sm:mb-6 sm:max-w-none sm:text-[11px] sm:tracking-[0.28em]">
              <span className="h-px w-6 shrink-0 bg-gradient-to-r from-violet to-pop sm:w-8" />
              {t.hero.kicker}
            </p>
            <HeroSlider reduced={reduced} />
            <HeroActions />
          </div>

          <div ref={copyRef} className="hidden will-change-transform lg:block">
            <p className="mb-5 flex max-w-[18rem] items-center gap-3 font-mono text-[10px] uppercase tracking-[0.18em] text-muted sm:mb-6 sm:max-w-none sm:text-[11px] sm:tracking-[0.28em]">
              <span className="h-px w-6 shrink-0 bg-gradient-to-r from-violet to-pop sm:w-8" />
              {t.hero.kicker}
            </p>
            <h1 className="sr-only">
              {t.hero.headlines[systemLayers[activeIndex]].line1}{" "}
              {t.hero.headlines[systemLayers[activeIndex]].line2}
            </h1>
            <div className="grid overflow-hidden" aria-hidden="true">
              {systemLayers.map((layer, index) => {
                const offset = index - activeIndex;
                return (
                  <p
                    key={layer}
                    className={cn(
                      "display col-start-1 row-start-1 max-w-[12ch] font-semibold tracking-tight text-ink text-[clamp(2.35rem,9vw,7.5rem)]",
                      locale === "es" ? "leading-[1.08]" : "leading-[0.96] sm:leading-[0.92]",
                    )}
                    style={layerMotion(offset, reduced)}
                  >
                    {t.hero.headlines[layer].line1}
                    <span className="mt-1 block max-w-full bg-gradient-to-r from-lime via-violet to-pop bg-clip-text pr-[0.12em] pb-[0.08em] text-transparent">
                      {t.hero.headlines[layer].line2}
                    </span>
                  </p>
                );
              })}
            </div>

            <div
              aria-live="polite"
              className="relative mt-6 h-[13.25rem] max-w-xl overflow-hidden sm:mt-7 sm:h-[10.25rem]"
            >
              {systemLayers.map((layer, index) => {
                const offset = index - activeIndex;
                const visible = offset === 0;
                return (
                  <div
                    key={layer}
                    aria-hidden={!visible}
                    className="absolute inset-x-0 top-0 h-full"
                    style={{
                      ...layerMotion(offset, reduced),
                      pointerEvents: visible ? "auto" : "none",
                    }}
                  >
                    <p className="kicker mb-3">
                      {String(index + 1).padStart(2, "0")} — {t.hero.layers[layer]}
                    </p>
                    <p className="max-w-md text-base leading-7 text-muted sm:text-lg">
                      {t.hero.layerStories[layer]}
                    </p>
                    <div className="mt-4 flex flex-wrap gap-2">
                      {layerSkills[layer].map((skill, skillIndex) => (
                        <span
                          key={skill}
                          className="inline-flex h-fit items-center self-start rounded-full border border-line bg-bg-elevated/70 px-2.5 py-1 font-mono text-[10px] leading-none text-muted"
                          style={{
                            opacity: visible ? 1 : 0,
                            transform:
                              visible || reduced ? "translate3d(0, 0, 0)" : "translate3d(0, 12px, 0)",
                            transition: reduced
                              ? "none"
                              : `opacity 420ms cubic-bezier(0.16, 1, 0.3, 1) ${visible ? 160 + skillIndex * 50 : 0}ms, transform 420ms cubic-bezier(0.16, 1, 0.3, 1) ${visible ? 160 + skillIndex * 50 : 0}ms`,
                          }}
                        >
                          {skill}
                        </span>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>

            <HeroActions />
          </div>

          <div className="absolute bottom-6 left-5 hidden max-w-[70%] items-center gap-3 text-[10px] uppercase tracking-[0.18em] text-muted sm:bottom-8 sm:left-6 sm:max-w-none sm:text-xs sm:tracking-[0.22em] lg:left-8 lg:flex">
            <Mouse className="h-4 w-4" />
            {t.hero.scroll}
          </div>

          <LayerRail />
        </div>
      </div>
    </section>
  );
}
