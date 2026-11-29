import Image from "next/image";

export type HeroDirection = "right" | "bottom";

// One row per direction: the side the text sits on gets the dark end of the gradient.
// A new direction is a new entry, HeroBackdrop itself does not change.
const SHADES: Record<HeroDirection, string> = {
  right: "bg-linear-to-r from-[rgba(5,12,22,0.94)] via-[rgba(5,12,22,0.8)] via-42% to-[rgba(5,12,22,0.15)]",
  bottom: "bg-linear-to-b from-[rgba(5,12,22,0.15)] via-[rgba(5,12,22,0.55)] via-55% to-[rgba(5,12,22,0.92)]",
};

/**
 * The hero photo with a dark gradient over it, behind the landing page and the login panel (SCRUM-394).
 * Fills its nearest positioned parent. Purely decorative, so it is hidden from screen readers; the navy colour
 * behind the photo keeps light text readable if the photo does not load.
 */
export function HeroBackdrop({ direction }: Readonly<{ direction: HeroDirection }>) {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[#0b1a2b]">
      {/* unoptimized: the photo is already sized for the page, and the standalone image needs no image optimizer. */}
      <Image src="/landing/hero.jpg" alt="" fill priority unoptimized sizes="100vw" className="object-cover" />
      <div data-shade className={`absolute inset-0 ${SHADES[direction]}`} />
    </div>
  );
}
