import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Building2, Check, Copy, Navigation, Store, Truck } from "lucide-react";
import { toast } from "sonner";
import { getOfficeLocations, type OfficeLocation } from "@/data/catalog";
import { useReducedMotionSafe } from "@/lib/motion";

const SPRING = { type: "spring", stiffness: 210, damping: 30 } as const;
const iconFor = (id: string) => (id === "marakanam" ? Store : Building2);

export async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Browsers or embeds that block the async clipboard API
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.cssText = "position:fixed;opacity:0;pointer-events:none";
    document.body.appendChild(ta);
    ta.select();
    let ok = false;
    try {
      ok = document.execCommand("copy");
    } catch {
      ok = false;
    }
    ta.remove();
    return ok;
  }
}

/** Both offices side by side. The chosen one opens up and shows its live map. */
export function Offices({ address, className = "" }: { address?: unknown; className?: string }) {
  const offices = getOfficeLocations(address);
  const [active, setActive] = useState(offices[0].id);
  return (
    <div className={className}>
      <Route offices={offices} active={active} onPick={setActive} />
      <div className="mt-6 flex flex-col gap-4 lg:h-[27rem] lg:flex-row">
        {offices.map((o) => (
          <OfficePanel
            key={o.id}
            office={o}
            open={o.id === active}
            onOpen={() => setActive(o.id)}
          />
        ))}
      </div>
    </div>
  );
}

/* The road between the two offices, with a truck that drives to the one you pick. */
function Route({
  offices,
  active,
  onPick,
}: {
  offices: OfficeLocation[];
  active: string;
  onPick: (id: string) => void;
}) {
  const reduce = useReducedMotionSafe();
  const at = Math.max(
    0,
    offices.findIndex((o) => o.id === active),
  );
  const pos = offices.length > 1 ? at / (offices.length - 1) : 0;
  return (
    <div
      role="group"
      aria-label="Choose an office"
      className="mx-auto flex max-w-3xl items-center gap-3 sm:gap-5"
    >
      <RouteStop office={offices[0]} on={at === 0} onPick={onPick} />
      <div aria-hidden className="relative h-10 min-w-0 flex-1">
        <svg
          className="absolute inset-0 h-full w-full overflow-visible"
          preserveAspectRatio="none"
          viewBox="0 0 100 40"
        >
          <path
            d="M0 20 H100"
            stroke="var(--hairline)"
            strokeWidth={8}
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
          />
          <path
            d="M0 20 H100"
            stroke="var(--brass)"
            strokeWidth={2}
            strokeDasharray="10 10"
            vectorEffect="non-scaling-stroke"
            className="road-dash"
          />
        </svg>
        <motion.span
          className="absolute top-1/2 grid h-10 w-10 place-items-center rounded-full bg-brass text-white shadow-lift"
          initial={false}
          animate={{
            left: `${pos * 100}%`,
            x: `${-pos * 100}%`,
            y: "-50%",
            scaleX: at === 0 ? -1 : 1,
          }}
          transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 70, damping: 16 }}
        >
          <Truck className="h-5 w-5" />
        </motion.span>
      </div>
      {offices[1] && <RouteStop office={offices[1]} on={at === 1} onPick={onPick} />}
    </div>
  );
}

function RouteStop({
  office,
  on,
  onPick,
}: {
  office: OfficeLocation;
  on: boolean;
  onPick: (id: string) => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={() => onPick(office.id)}
      className={`press min-h-11 rounded-full px-4 text-sm font-bold transition sm:px-6 sm:text-base ${on ? "bg-ink text-background" : "border border-hairline bg-surface text-ink hover:border-brass/50"}`}
    >
      {office.shortCity}
    </button>
  );
}

function OfficePanel({
  office: o,
  open,
  onOpen,
}: {
  office: OfficeLocation;
  open: boolean;
  onOpen: () => void;
}) {
  const Icon = iconFor(o.id);
  const [copied, setCopied] = useState(false);
  return (
    <motion.section
      layout
      aria-label={`${o.label}, ${o.heading}`}
      transition={SPRING}
      onClick={open ? undefined : onOpen}
      className={`relative min-w-0 overflow-hidden rounded-[2rem] border bg-surface ${open ? "border-beam border-brass/30 shadow-lift lg:flex-[2.4]" : "cursor-pointer border-hairline transition-colors hover:border-brass/50 lg:flex-1"}`}
    >
      <div className={`flex h-full flex-col ${open ? "lg:flex-row" : ""}`}>
        <motion.div
          layout="position"
          transition={SPRING}
          className={`relative z-10 flex flex-col p-6 sm:p-8 ${open ? "lg:w-[23rem] lg:shrink-0" : "h-full"}`}
        >
          <span
            className="grid h-12 w-12 place-items-center rounded-2xl text-white"
            style={{ background: "var(--gradient-brand)" }}
          >
            <Icon className="h-6 w-6" />
          </span>
          <h3 className="mt-5 font-display text-2xl font-black tracking-tight text-ink sm:text-3xl">
            {o.shortCity}
          </h3>
          <p className="mt-1 text-sm font-semibold text-brass">{o.label}</p>
          <address className="mt-4 not-italic leading-relaxed text-ink/75">
            {o.lines.map((l) => (
              <span key={l} className="block">
                {l}
              </span>
            ))}
          </address>
          <div className="mt-auto flex flex-wrap gap-2 pt-6">
            {open ? (
              <>
                <a
                  href={o.mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="press inline-flex h-11 items-center gap-2 rounded-full bg-ink px-5 text-sm font-semibold text-background hover:bg-ink/85"
                >
                  <Navigation className="h-4 w-4" /> Directions
                </a>
                <button
                  type="button"
                  onClick={async () => {
                    if (!(await copyText(o.full)))
                      return void toast.error("Couldn't copy. Please select the text instead.");
                    setCopied(true);
                    setTimeout(() => setCopied(false), 1800);
                  }}
                  className="press inline-flex h-11 items-center gap-2 rounded-full border border-ink/15 px-5 text-sm font-semibold text-ink hover:bg-background"
                >
                  {copied ? (
                    <Check className="h-4 w-4 text-emerald-600" />
                  ) : (
                    <Copy className="h-4 w-4" />
                  )}{" "}
                  <span aria-live="polite">{copied ? "Copied" : "Copy address"}</span>
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={onOpen}
                className="inline-flex h-11 items-center text-sm font-bold text-brass hover:underline"
              >
                Show on map
              </button>
            )}
          </div>
        </motion.div>
        <AnimatePresence initial={false}>
          {open && (
            <motion.div
              key="map"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.35, delay: 0.1 }}
              className="relative h-64 min-w-0 flex-1 bg-muted lg:h-full"
            >
              <iframe
                title={`Map of our ${o.shortCity} office`}
                src={o.embedUrl}
                className="absolute inset-0 h-full w-full border-0"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
              />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.section>
  );
}
