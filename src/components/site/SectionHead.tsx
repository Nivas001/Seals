import type { ReactNode } from "react";
import { Reveal, Sheen } from "@/lib/motion";

/** Centred section heading used across the public pages. `accent` is the sweeping blue part. */
export function SectionHead({
  title,
  accent,
  children,
  className = "",
}: {
  title: string;
  accent?: string;
  children?: ReactNode;
  className?: string;
}) {
  return (
    <Reveal className={`mx-auto max-w-4xl text-center ${className}`}>
      <h2 className="text-balance font-display text-4xl font-black leading-[1.02] tracking-tight text-ink sm:text-5xl xl:text-6xl">
        {title}
        {accent && (
          <>
            {" "}
            <Sheen>{accent}</Sheen>
          </>
        )}
      </h2>
      {children && (
        <div className="mx-auto mt-4 max-w-2xl text-pretty text-base leading-relaxed text-muted-foreground sm:text-lg">
          {children}
        </div>
      )}
    </Reveal>
  );
}
