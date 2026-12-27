/**
 * ZOTO logo, redrawn as vector from the founder's concept.
 * The magenta arc bridges the two O's (student ↔ mentor) and is the T's crossbar.
 * One stroke weight (16) throughout, the Z tucked in close to the first O, the arc emerges cleanly from each O
 * (no thin cut-outs), and the gold dot sits clear of the last O so it reads well when small.
 *
 * Static copies of these shapes live in /public/logo.svg, /public/logo-light.svg and /public/mark.svg.
 * Keep them in step if the geometry changes.
 */

export const BRAND_COLORS = {
  plum: "#3A1530",
  magenta: "#8E1B55",
  gold: "#B8863A",
  cream: "#F6EFE9",
  // versions for dark backgrounds
  magentaLight: "#E2709F",
  goldLight: "#D9A550",
};

type Palette = { ink: string; arc: string; dot: string };
const ON_LIGHT: Palette = { ink: BRAND_COLORS.plum, arc: BRAND_COLORS.magenta, dot: BRAND_COLORS.gold };
const ON_DARK: Palette = { ink: BRAND_COLORS.cream, arc: BRAND_COLORS.magentaLight, dot: BRAND_COLORS.goldLight };

/** Full "ZOTO" wordmark. viewBox 10 10 344 112. */
export function Wordmark({ light = false, className = "h-7 w-auto", title = "ZOTO" }: { light?: boolean; className?: string; title?: string }) {
  const c = light ? ON_DARK : ON_LIGHT;
  return (
    <svg viewBox="10 10 344 112" className={className} role="img" aria-label={title}>
      <polygon points="10,20 94,20 94,36 32,104 94,104 94,120 10,120 10,104 72,36 10,36" fill={c.ink} />
      <rect x={216} y={20} width={16} height={100} fill={c.ink} />
      <path d="M179.7 40.3 C184 34 189 28 198 28 L250 28 C259 28 264 34 268.3 40.3" fill="none" stroke={c.arc} strokeWidth={16} strokeLinecap="round" />
      <circle cx={150} cy={70} r={42} fill="none" stroke={c.ink} strokeWidth={16} strokeLinecap="round" />
      <circle cx={298} cy={70} r={42} fill="none" stroke={c.ink} strokeWidth={16} strokeLinecap="round" />
      <circle cx={345} cy={23} r={9} fill={c.dot} />
    </svg>
  );
}

/** Square icon mark: two O's bridged by the arc, plus the gold dot. viewBox 0 0 100 100. */
export function IconMark({ light = false, className = "h-8 w-8", title = "ZOTO" }: { light?: boolean; className?: string; title?: string }) {
  const c = light ? ON_DARK : ON_LIGHT;
  return (
    <svg viewBox="0 0 100 100" className={className} role="img" aria-label={title}>
      <g transform="translate(-3 -5)">
        <path d="M37.6 49.4 C42 42 46 39 50 39 C54 39 58 42 62.4 49.4" fill="none" stroke={c.arc} strokeWidth={9} strokeLinecap="round" />
        <circle cx={27} cy={60} r={15} fill="none" stroke={c.ink} strokeWidth={9} />
        <circle cx={73} cy={60} r={15} fill="none" stroke={c.ink} strokeWidth={9} />
        <circle cx={93.2} cy={39.8} r={5} fill={c.dot} />
      </g>
    </svg>
  );
}

export function Logo({ light = false }: { light?: boolean }) {
  return <Wordmark light={light} className="h-7 w-auto" />;
}
