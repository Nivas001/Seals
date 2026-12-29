import { Link } from "@tanstack/react-router";
import * as Dialog from "@radix-ui/react-dialog";
import { Check, ClipboardList, Minus, Plus, Trash2, X } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { toast } from "sonner";
import {
  MAX_QUOTE_ITEMS,
  quoteList,
  useQuoteList,
  useQuoteListOpen,
  type QuoteItem,
} from "@/lib/quote-list";

/** Adds a part to the quote list. Once added, it opens the list instead. */
export function AddToQuote({
  item,
  size = "sm",
  className = "",
  label = "Add to quote",
}: {
  item: Omit<QuoteItem, "qty">;
  size?: "sm" | "lg";
  className?: string;
  label?: string;
}) {
  const added = useQuoteList().some((i) => i.slug === item.slug);
  return (
    <button
      type="button"
      className={`press inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full border text-sm font-semibold ${size === "lg" ? "h-12 px-6" : "min-h-11 px-4"} ${added ? "border-emerald-600/30 bg-emerald-500/10 text-emerald-800" : "border-ink/15 bg-surface text-ink hover:border-brass hover:bg-brass hover:text-white"} ${className}`}
      aria-label={
        added ? `${item.name} is on your quote list. Open the list` : `${label}: ${item.name}`
      }
      onClick={() => {
        if (added) return quoteList.setOpen(true);
        if (quoteList.add(item))
          toast.success(`${item.name} added to your quote list`, {
            action: { label: "View list", onClick: () => quoteList.setOpen(true) },
          });
        else
          toast.error(
            `A quote list holds up to ${MAX_QUOTE_ITEMS} parts. Send this one first, then start another.`,
          );
      }}
    >
      <AnimatePresence initial={false} mode="popLayout">
        <motion.span
          key={String(added)}
          initial={{ scale: 0, rotate: -90 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{ type: "spring", stiffness: 500, damping: 22 }}
          className="grid"
        >
          {added ? (
            <Check aria-hidden className="h-4 w-4" />
          ) : (
            <Plus aria-hidden className="h-4 w-4" />
          )}
        </motion.span>
      </AnimatePresence>
      {added ? "On your list" : label}
    </button>
  );
}

export function QuoteRows({ items }: { items: QuoteItem[] }) {
  return (
    <ul className="divide-y divide-hairline">
      {items.map((i) => (
        <li key={i.slug} className="flex gap-3 py-4">
          <span className="h-16 w-20 shrink-0 overflow-hidden rounded-xl bg-muted">
            {i.image && (
              <img src={i.image} alt="" loading="lazy" className="h-full w-full object-cover" />
            )}
          </span>
          <div className="min-w-0 flex-1">
            <div className="font-semibold leading-snug text-ink">{i.name}</div>
            <div className="text-sm text-muted-foreground">{i.category}</div>
            <div className="mt-2 flex items-center justify-between gap-2">
              <div className="flex items-center overflow-hidden rounded-full border border-hairline">
                <button
                  type="button"
                  aria-label={`Fewer ${i.name}`}
                  disabled={i.qty <= 1}
                  onClick={() => quoteList.setQty(i.slug, i.qty - 1)}
                  className="grid h-10 w-10 place-items-center text-ink disabled:opacity-35"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <input
                  inputMode="numeric"
                  aria-label={`Quantity of ${i.name}`}
                  value={i.qty}
                  onChange={(e) =>
                    quoteList.setQty(i.slug, Number(e.target.value.replace(/\D/g, "")))
                  }
                  onFocus={(e) => e.target.select()}
                  className="h-10 w-12 border-x border-hairline bg-transparent text-center text-base font-semibold tabular-nums !outline-none focus:bg-muted"
                />
                <button
                  type="button"
                  aria-label={`More ${i.name}`}
                  onClick={() => quoteList.setQty(i.slug, i.qty + 1)}
                  className="grid h-10 w-10 place-items-center text-ink"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
              <button
                type="button"
                aria-label={`Remove ${i.name}`}
                onClick={() => quoteList.remove(i.slug)}
                className="grid h-10 w-10 place-items-center rounded-full text-muted-foreground hover:bg-muted hover:text-destructive"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </div>
        </li>
      ))}
    </ul>
  );
}

/** Slide-in panel with the collected parts, mounted once by the navbar. */
export function QuoteDrawer() {
  const open = useQuoteListOpen();
  const items = useQuoteList();
  return (
    <Dialog.Root open={open} onOpenChange={quoteList.setOpen}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[70] bg-ink/55 backdrop-blur-sm data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=open]:fade-in-0 data-[state=closed]:fade-out-0" />
        <Dialog.Content
          aria-describedby={undefined}
          className="fixed inset-y-0 right-0 z-[71] flex w-full max-w-md flex-col bg-surface text-ink outline-none duration-300 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=open]:slide-in-from-right data-[state=closed]:slide-out-to-right"
        >
          <div className="flex items-center justify-between border-b border-hairline py-3 pl-5 pr-3">
            <Dialog.Title className="font-display text-xl font-black tracking-tight">
              Your quote list
            </Dialog.Title>
            <Dialog.Close
              aria-label="Close quote list"
              className="grid h-11 w-11 place-items-center rounded-full hover:bg-muted"
            >
              <X className="h-5 w-5" />
            </Dialog.Close>
          </div>
          {items.length === 0 ? (
            <div className="flex flex-1 flex-col items-start justify-center px-8">
              <ClipboardList aria-hidden className="h-10 w-10 text-brass" strokeWidth={1.5} />
              <p className="mt-4 font-display text-xl font-black">No parts on the list yet</p>
              <p className="mt-2 text-muted-foreground">
                Add parts as you browse, set quantities, and send them to us as one enquiry.
              </p>
              <Link
                to="/catalog"
                onClick={() => quoteList.setOpen(false)}
                className="press mt-6 inline-flex h-12 items-center rounded-full bg-ink px-6 text-sm font-semibold text-background hover:bg-ink/85"
              >
                Browse all parts
              </Link>
            </div>
          ) : (
            <>
              <div className="flex-1 overflow-y-auto overscroll-contain px-5">
                <QuoteRows items={items} />
              </div>
              <div className="border-t border-hairline p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
                <Link
                  to="/contact"
                  hash="enquiry"
                  onClick={() => quoteList.setOpen(false)}
                  className="press inline-flex h-12 w-full items-center justify-center rounded-full bg-brass text-sm font-semibold text-white hover:bg-brass/90"
                >
                  Request a quote for {items.length} {items.length === 1 ? "part" : "parts"}
                </Link>
                <p className="mt-3 text-center text-sm text-muted-foreground">
                  We reply within one working day.
                </p>
              </div>
            </>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
