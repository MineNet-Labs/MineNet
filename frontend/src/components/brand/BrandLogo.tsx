import Image from "next/image";

/**
 * The MineNet logo, from the official artwork with a transparent background
 * (public/brand/logo-*.png), so it sits cleanly on any surface.
 *
 * - "horizontal": pin mark + wordmark side by side (headers, sidebars, footer)
 * - "stacked": the full logo, mark above the wordmark (centred cards)
 * - "mark": the pin mark only (collapsed sidebar, favicons, avatars)
 */
const MARK = { src: "/brand/logo-mark.png", w: 807, h: 538 };
const WORD = { src: "/brand/logo-wordmark.png", w: 1391, h: 249 };
const STACK = { src: "/brand/logo-stacked.png", w: 1391, h: 789 };

export function BrandLogo({ variant = "horizontal", height = 40, priority, className = "" }: { variant?: "horizontal" | "stacked" | "mark"; height?: number; priority?: boolean; className?: string }) {
  if (variant === "mark") return <Image src={MARK.src} alt="MineNet" width={Math.round((height * MARK.w) / MARK.h)} height={height} priority={priority} className={className} />;
  if (variant === "stacked") return <Image src={STACK.src} alt="MineNet" width={Math.round((height * STACK.w) / STACK.h)} height={height} priority={priority} className={className} />;
  const wordH = Math.round(height * 0.5);
  return (
    <span className={`inline-flex items-center gap-2 ${className}`} aria-label="MineNet">
      <Image src={MARK.src} alt="" width={Math.round((height * MARK.w) / MARK.h)} height={height} priority={priority} />
      <Image src={WORD.src} alt="MineNet" width={Math.round((wordH * WORD.w) / WORD.h)} height={wordH} priority={priority} className="mt-0.5" />
    </span>
  );
}
