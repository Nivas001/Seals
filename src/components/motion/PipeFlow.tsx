import { useRef, type CSSProperties } from "react";
import { useInView } from "framer-motion";

/* Process piping drawn behind a section: faint pipes with pulses of fluid passing from run to run.
   The pipes are a still drawing; only the pulses move, as composited transforms, and only while the
   section is on screen. The drawing stretches with its box so percentages line up with the pipes. */
const W = 1440;
const H = 600;
const PIPES = [
  "M0 90 H260 a30 30 0 0 1 30 30 V210 a30 30 0 0 0 30 30 H620 a30 30 0 0 0 30 -30 V130 a30 30 0 0 1 30 -30 H1440",
  "M0 470 H180 a30 30 0 0 0 30 -30 V360 a30 30 0 0 1 30 -30 H520 a30 30 0 0 1 30 30 V440 a30 30 0 0 0 30 30 H1000 a30 30 0 0 0 30 -30 V330 a30 30 0 0 1 30 -30 H1440",
  "M880 0 V60 a30 30 0 0 0 30 30 H1180 a30 30 0 0 1 30 30 V600",
  "M120 600 V560 a30 30 0 0 1 30 -30 H760 a30 30 0 0 0 30 -30 V0",
];
// Straight runs in the order the fluid passes them: from, to, and when (seconds).
const RUNS: { a: [number, number]; b: [number, number]; at: number }[] = [
  { a: [0, 90], b: [260, 90], at: 0 },
  { a: [320, 240], b: [620, 240], at: 1.6 },
  { a: [680, 100], b: [1440, 100], at: 3 },
  { a: [0, 470], b: [180, 470], at: 2 },
  { a: [240, 330], b: [520, 330], at: 3.2 },
  { a: [580, 470], b: [1000, 470], at: 4.4 },
  { a: [1060, 300], b: [1440, 300], at: 5.8 },
  { a: [1210, 120], b: [1210, 600], at: 1 },
  { a: [150, 530], b: [760, 530], at: 0.6 },
  { a: [790, 500], b: [790, 0], at: 2.2 },
];
const pct = (n: number, of: number) => `${(n / of) * 100}%`;

export function PipeFlow({
  className = "",
  tone = "light",
}: {
  className?: string;
  tone?: "light" | "dark";
}) {
  const ref = useRef<HTMLDivElement>(null);
  const live = useInView(ref);
  const dark = tone === "dark";
  const pipe = dark ? "rgba(255,255,255,0.10)" : "color-mix(in oklab, var(--ink) 7%, transparent)";
  const fluid = dark ? "rgba(186,230,253,0.95)" : "var(--brass)";
  return (
    <div
      ref={ref}
      aria-hidden
      className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`}
    >
      <svg
        viewBox={`0 0 ${W} ${H}`}
        preserveAspectRatio="none"
        className="absolute inset-0 h-full w-full"
        fill="none"
      >
        {PIPES.map((d) => (
          <path key={d} d={d} stroke={pipe} strokeWidth={9} vectorEffect="non-scaling-stroke" />
        ))}
      </svg>
      {live &&
        RUNS.map(({ a, b, at }) => {
          const vertical = a[0] === b[0];
          const up = vertical && b[1] < a[1];
          const box: CSSProperties = vertical
            ? {
                left: pct(a[0], W),
                top: pct(Math.min(a[1], b[1]), H),
                height: pct(Math.abs(b[1] - a[1]), H),
                width: 3,
                marginLeft: -1.5,
              }
            : {
                left: pct(a[0], W),
                top: pct(a[1], H),
                width: pct(b[0] - a[0], W),
                height: 3,
                marginTop: -1.5,
              };
          return (
            <span key={`${a}-${b}`} className="absolute overflow-hidden rounded-full" style={box}>
              <span
                className={`${vertical ? (up ? "pulse-up" : "pulse-y") : "pulse-x"} absolute inset-0 rounded-full`}
                style={{
                  background: `linear-gradient(${vertical ? (up ? "0deg" : "180deg") : "90deg"}, transparent 55%, ${fluid})`,
                  animationDelay: `${at}s`,
                }}
              />
            </span>
          );
        })}
    </div>
  );
}
