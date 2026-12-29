import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { photoSet } from "@/lib/media";
import { motion } from "framer-motion";
import { morphPhoto } from "@/lib/motion";

type FanItem = { slug: string; name: string; image?: string | null };

/** Hand of product photos that fans out when it appears and lifts the one being pointed at. */
export function PhotoFan({ items, className = "" }: { items: FanItem[]; className?: string }) {
  const [active, setActive] = useState<number | null>(null);
  const cards = items.filter((i) => i.image).slice(0, 5);
  const mid = (cards.length - 1) / 2;
  return (
    <ul
      className={`relative mx-auto h-64 w-full max-w-xl sm:h-80 ${className}`}
      onPointerLeave={() => setActive(null)}
    >
      {cards.map((c, i) => {
        const o = i - mid;
        const push = active === null || active === i ? 0 : i < active ? -5 : 5;
        return (
          <motion.li
            key={c.slug}
            initial={{ x: "-50%", rotate: 0, y: 40, opacity: 0 }}
            animate={{
              x: `${-50 + o * 46 + push}%`,
              rotate: active === i ? 0 : o * 7,
              y: active === i ? -18 : Math.abs(o) * 14,
              scale: active === i ? 1.08 : 1,
              opacity: 1,
            }}
            transition={{
              type: "spring",
              stiffness: 210,
              damping: 22,
              delay: active === null ? 0.12 + i * 0.05 : 0,
            }}
            style={{ zIndex: active === i ? 20 : 10 - Math.abs(Math.round(o)) }}
            className="absolute left-1/2 top-6 w-[42%] max-w-52 origin-bottom"
            onPointerEnter={() => setActive(i)}
          >
            <Link
              to="/products/$category"
              params={{ category: c.slug }}
              onClick={morphPhoto}
              onFocus={() => setActive(i)}
              onBlur={() => setActive(null)}
              className="block overflow-hidden rounded-3xl border-4 border-white bg-surface shadow-lift"
            >
              <img
                src={c.image!}
                srcSet={photoSet(c.image)}
                sizes="208px"
                alt=""
                className="aspect-[4/5] w-full object-cover"
                decoding="async"
              />
              <span className="absolute inset-x-4 bottom-4 rounded-full bg-white/90 px-3 py-1.5 text-center text-xs font-bold text-ink backdrop-blur">
                {c.name}
              </span>
            </Link>
          </motion.li>
        );
      })}
    </ul>
  );
}
