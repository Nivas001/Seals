import { useRef, type ReactNode } from "react";
import {
  motion,
  useAnimationFrame,
  useInView,
  useMotionValue,
  useScroll,
  useSpring,
  useTransform,
  useVelocity,
} from "framer-motion";
import { useReducedMotionSafe } from "@/lib/motion";

const wrap = (min: number, max: number, v: number) =>
  ((((v - min) % (max - min)) + (max - min)) % (max - min)) + min;

/** Endless row that drifts on its own, speeds up with scrolling and pauses under the pointer. */
export function VelocityMarquee({
  children,
  speed = 1.6,
  reverse = false,
  className = "",
}: {
  children: ReactNode;
  speed?: number;
  reverse?: boolean;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref);
  const reduce = useReducedMotionSafe();
  const paused = useRef(false);
  const base = useMotionValue(0);
  const { scrollY } = useScroll();
  const velocity = useSpring(useVelocity(scrollY), { damping: 50, stiffness: 300 });
  const boost = useTransform(velocity, [-1500, 0, 1500], [4, 0, 4], { clamp: true });
  const x = useTransform(base, (v) => `${wrap(-50, 0, v)}%`);

  useAnimationFrame((_, delta) => {
    if (!inView || reduce || paused.current) return;
    base.set(
      base.get() + (reverse ? 1 : -1) * speed * (1 + boost.get()) * (Math.min(delta, 50) / 1000),
    );
  });

  return (
    <div
      ref={ref}
      onPointerEnter={(e) => {
        if (e.pointerType === "mouse") paused.current = true;
      }}
      onPointerLeave={() => {
        paused.current = false;
      }}
      onFocusCapture={() => {
        paused.current = true;
      }}
      onBlurCapture={() => {
        paused.current = false;
      }}
      className={`overflow-hidden [mask-image:linear-gradient(90deg,transparent,#000_6%,#000_94%,transparent)] ${className}`}
    >
      <motion.div style={{ x }} className="flex w-max">
        <div className="flex shrink-0">{children}</div>
        {/* Second copy closes the loop; hidden from keyboards and screen readers */}
        <div className="flex shrink-0" aria-hidden inert>
          {children}
        </div>
      </motion.div>
    </div>
  );
}
