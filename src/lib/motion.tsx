import { useInView, useReducedMotion, animate } from "framer-motion";
import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ElementType,
  type HTMLAttributes,
  type MouseEvent,
  type ReactNode,
} from "react";

/* Shared motion language for the public site.
   One easing curve and two springs, so every reveal, hover and transition feels like the same hand made it.
   Entrances are CSS (Reveal, WordReveal, .enter) so they stay smooth while the page is loading;
   framer-motion drives what follows the pointer, the scroll position or a layout change. */

export const EASE_OUT = [0.22, 1, 0.36, 1] as const;

/** Soft, settled spring for content entering the screen. */
export const SPRING_SOFT = { type: "spring", stiffness: 140, damping: 22, mass: 0.9 } as const;

/** Quick spring for hover and press feedback. */
export const SPRING_SNAPPY = { type: "spring", stiffness: 420, damping: 30 } as const;

/** View-transition name shared by the tapped category photo and the category page header. */
export const CATEGORY_MORPH = "cat-hero";

/**
 * onClick for a category or product card link: names only the tapped card's photo, so that one
 * photo morphs into the next page's header while the rest of the page fades. Cards never carry the
 * name otherwise; a list of named photos would all fly to the next page at once.
 */
export function morphPhoto(e: MouseEvent<HTMLElement>) {
  if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  document.querySelectorAll<HTMLElement>("[data-morph-source]").forEach((el) => {
    el.style.viewTransitionName = "";
    el.removeAttribute("data-morph-source");
  });
  // The header on the current category page also carries the name; drop it so the names stay unique.
  document.querySelectorAll<HTMLElement>("[data-morph-target]").forEach((el) => {
    el.style.viewTransitionName = "none";
  });
  // Cards with a stretched link keep the photo beside the link; they mark their root.
  const img = (e.currentTarget.closest("[data-morph-card]") ?? e.currentTarget).querySelector(
    "img",
  );
  if (!img) return;
  img.style.viewTransitionName = CATEGORY_MORPH;
  img.setAttribute("data-morph-source", "");
}

/** Kept name for existing category links. */
export const morphCategoryPhoto = morphPhoto;

/**
 * useReducedMotion that agrees with the server on the first render. The server cannot know the
 * visitor's setting; reading it during hydration rebuilt whole pages and left sections blank.
 */
export function useReducedMotionSafe() {
  const reduce = useReducedMotion();
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  return ready && !!reduce;
}

/**
 * Plays an entrance the first time its content scrolls into view.
 * The server HTML is fully visible; only content still below the screen is hidden once the page is
 * running, so nothing stays blank if scripts are slow or fail. The movement itself is CSS.
 */
export function Reveal({
  children,
  className,
  style,
  delay = 0,
  as: Tag = "div",
  tilt = false,
  ...rest
}: {
  children?: ReactNode;
  className?: string;
  style?: CSSProperties;
  delay?: number;
  as?: ElementType;
  /** Swings up from a slight backwards lean, for cards. */
  tilt?: boolean;
} & Omit<HTMLAttributes<HTMLElement>, "children">) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (el.getBoundingClientRect().top < window.innerHeight * 0.95) return;
    el.dataset.reveal = "wait";
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        el.dataset.reveal = "in";
        io.disconnect();
      },
      // The tall top margin also catches what a fast scroll or anchor link jumped straight past.
      { rootMargin: "100000px 0px -8% 0px" },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      delete el.dataset.reveal;
    };
  }, []);
  return (
    <Tag
      ref={ref}
      className={`${tilt ? "reveal-tilt " : ""}${className ?? ""}`}
      style={{ ...style, "--reveal-delay": `${delay}s` } as CSSProperties}
      {...rest}
    >
      {children}
    </Tag>
  );
}

/** Splits a heading into words that rise into place one after another. */
export function WordReveal({
  text,
  className,
  delay = 0,
}: {
  text: string;
  className?: string;
  delay?: number;
}) {
  return (
    <span className={className} aria-label={text} role="text">
      {text.split(" ").map((w, i, all) => (
        <span
          key={i}
          aria-hidden
          className="-mb-[0.12em] inline-block overflow-hidden pb-[0.12em] align-bottom"
        >
          <span
            className="enter-word inline-block"
            style={{ animationDelay: `${delay + i * 0.06}s` }}
          >
            {w}
            {i < all.length - 1 ? "\u00a0" : ""}
          </span>
        </span>
      ))}
    </span>
  );
}

/** Accent words in the brand gradient, with one sweep of light when they come into view. */
export function Sheen({ children, className = "" }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: "0px 0px -15% 0px" });
  return (
    <span
      ref={ref}
      className={`text-sheen -mb-[0.16em] inline-block pb-[0.16em] pr-1 italic ${inView ? "text-sheen-run" : ""} ${className}`}
    >
      {children}
    </span>
  );
}

/** Counts up to `target` once visible, on the animation frame clock. */
export function CountUp({
  target,
  suffix = "",
  className,
}: {
  target: number;
  suffix?: string;
  className?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: "-60px" });
  const reduce = useReducedMotion();
  // The server HTML shows the real number; counting starts from zero once it is on screen.
  const [value, setValue] = useState(target);

  useEffect(() => {
    if (!inView) return;
    if (reduce) {
      setValue(target);
      return;
    }
    const controls = animate(0, target, {
      duration: 1.4,
      ease: EASE_OUT,
      onUpdate: (v) => setValue(Math.round(v)),
    });
    return () => controls.stop();
  }, [inView, target, reduce]);

  return (
    <span ref={ref} className={className}>
      {value}
      {suffix}
    </span>
  );
}
