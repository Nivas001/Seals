import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Command } from "cmdk";
import * as Dialog from "@radix-ui/react-dialog";
import { ArrowRight, Search, X } from "lucide-react";
import { getAllCategoriesWithProducts } from "@/lib/catalog";

type Hit = {
  key: string;
  name: string;
  category: string;
  categorySlug: string;
  slug?: string;
  image?: string | null;
};

const MAX_RESULTS = 7;

// Every word typed has to appear somewhere in the name or category; name matches come first.
function rank(hit: Hit, words: string[]) {
  const name = hit.name.toLowerCase();
  const all = `${name} ${hit.category.toLowerCase()}`;
  if (!words.every((w) => all.includes(w))) return -1;
  const phrase = words.join(" ");
  return (
    (name.startsWith(phrase) ? 4 : 0) +
    (name.includes(phrase) ? 2 : 0) +
    (words.every((w) => name.includes(w)) ? 1 : 0) +
    (hit.slug ? 0 : 0.5)
  );
}

/** Live search over every product and category, used in the home hero and in the header dialog. */
export function PartSearch({
  id,
  label = "Search parts",
  autoFocus = false,
  onDone,
}: {
  id: string;
  /** Accessible name; cmdk labels the input itself. */ label?: string;
  autoFocus?: boolean;
  onDone?: () => void;
}) {
  const navigate = useNavigate();
  const [q, setQ] = useState("");
  const [focused, setFocused] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  // Loaded once the visitor reaches for the search, then kept for the visit.
  const { data, isLoading, isError } = useQuery({
    queryKey: ["catalog-search"],
    queryFn: () => getAllCategoriesWithProducts(),
    enabled: focused || autoFocus,
    staleTime: 5 * 60_000,
  });

  const all = useMemo<Hit[]>(
    () =>
      (data ?? []).flatMap((c: any) => [
        {
          key: `c-${c.slug}`,
          name: c.name,
          category: "Category",
          categorySlug: c.slug,
          image: c.image,
        },
        ...c.products.map((p: any) => ({
          key: p.slug,
          name: p.name,
          category: c.name,
          categorySlug: c.slug,
          slug: p.slug,
          image: p.image || c.image,
        })),
      ]),
    [data],
  );
  const words = q.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const hits = words.length
    ? all
        .map((h) => ({ h, r: rank(h, words) }))
        .filter((x) => x.r >= 0)
        .sort((a, b) => b.r - a.r)
        .slice(0, MAX_RESULTS)
        .map((x) => x.h)
    : [];

  const finish = () => {
    setQ("");
    setFocused(false);
    inputRef.current?.blur();
    onDone?.();
  };
  const go = (h: Hit) => {
    finish();
    if (h.slug)
      navigate({
        to: "/products/$category/$item",
        params: { category: h.categorySlug, item: h.slug },
      });
    else navigate({ to: "/products/$category", params: { category: h.categorySlug } });
  };
  const ask = () => {
    const part = q.trim();
    finish();
    navigate({ to: "/contact", search: { product: part } });
  };

  const open = focused && words.length > 0;

  return (
    <Command
      shouldFilter={false}
      id={id}
      label={label}
      className="relative"
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setFocused(false);
      }}
      onKeyDown={(e) => {
        if (e.key === "Escape" && q) {
          e.preventDefault();
          e.stopPropagation();
          setQ("");
        }
      }}
    >
      <div className="flex h-14 items-center rounded-full border border-hairline bg-surface text-ink shadow-soft transition focus-within:border-brass focus-within:shadow-lift focus-within:ring-4 focus-within:ring-brass/15">
        <Search aria-hidden className="ml-5 h-5 w-5 shrink-0 text-brass" />
        <Command.Input
          ref={inputRef}
          value={q}
          onValueChange={setQ}
          onFocus={() => setFocused(true)}
          autoFocus={autoFocus}
          placeholder="Search a part, e.g. cartridge seal"
          className="h-full min-w-0 flex-1 bg-transparent px-3 text-base text-ink !outline-none placeholder:text-muted-foreground sm:text-lg"
        />
        {q && (
          <button
            type="button"
            aria-label="Clear search"
            onClick={() => {
              setQ("");
              inputRef.current?.focus();
            }}
            className="mr-1.5 grid h-11 w-11 place-items-center rounded-full text-muted-foreground hover:text-ink"
          >
            <X className="h-5 w-5" />
          </button>
        )}
      </div>

      <Command.List
        hidden={!open}
        className="absolute inset-x-0 top-full z-20 mt-2 max-h-[min(26rem,55dvh)] overflow-y-auto overscroll-contain rounded-3xl border border-hairline bg-surface p-2 text-left text-ink shadow-lift"
      >
        {open && isLoading && (
          <Command.Loading>
            <p className="px-3 py-4 text-sm text-muted-foreground">Loading the catalogue…</p>
          </Command.Loading>
        )}
        {open && isError && (
          <p className="px-3 py-4 text-sm text-muted-foreground">
            Search is unavailable right now. You can still send us the part name below.
          </p>
        )}
        {open && !isLoading && !isError && hits.length === 0 && (
          <p className="px-3 pb-2 pt-3 text-sm text-muted-foreground">
            Nothing in the catalogue matches “{q.trim()}”. We source unlisted parts too.
          </p>
        )}
        {hits.map((h) => (
          <Command.Item
            key={h.key}
            value={h.key}
            onSelect={() => go(h)}
            className="flex cursor-pointer items-center gap-3 rounded-2xl p-2 transition-colors data-[selected=true]:bg-brass/[0.08]"
          >
            <span className="h-11 w-14 shrink-0 overflow-hidden rounded-xl bg-muted">
              {h.image && <img src={h.image} alt="" className="h-full w-full object-cover" />}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate font-semibold">{h.name}</span>
              <span className="block truncate text-sm text-muted-foreground">{h.category}</span>
            </span>
            <ArrowRight aria-hidden className="h-4 w-4 shrink-0 text-muted-foreground" />
          </Command.Item>
        ))}
        {open && !isLoading && (
          <Command.Item
            value="ask-us"
            onSelect={ask}
            className="mt-1 flex cursor-pointer items-center justify-between gap-3 border-t border-hairline px-3 py-3 text-sm font-semibold text-brass data-[selected=true]:bg-brass/[0.08]"
          >
            <span className="min-w-0 truncate">Ask us to source “{q.trim()}”</span>
            <ArrowRight aria-hidden className="h-4 w-4 shrink-0" />
          </Command.Item>
        )}
      </Command.List>
    </Command>
  );
}

/** Header search: opens with the button, "/" or Ctrl/Cmd + K. */
export function SearchDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      const typing = !!t?.closest("input, textarea, select, [contenteditable=true]");
      const combo = e.key.toLowerCase() === "k" && (e.metaKey || e.ctrlKey);
      if (combo || (e.key === "/" && !typing && !e.metaKey && !e.ctrlKey && !e.altKey)) {
        e.preventDefault();
        onOpenChange(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onOpenChange]);

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[70] bg-ink/55 backdrop-blur-sm data-[state=open]:animate-in data-[state=open]:fade-in-0" />
        <Dialog.Content
          aria-describedby={undefined}
          className="fixed inset-x-4 top-4 z-[71] mx-auto max-w-2xl outline-none sm:top-[12vh]"
        >
          <div className="mb-3 flex items-center justify-between text-white">
            <Dialog.Title className="font-display text-xl font-bold">
              Search the catalogue
            </Dialog.Title>
            <Dialog.Close
              aria-label="Close search"
              className="grid h-11 w-11 place-items-center rounded-full hover:bg-white/15"
            >
              <X className="h-5 w-5" />
            </Dialog.Close>
          </div>
          <PartSearch id="header-search" autoFocus onDone={() => onOpenChange(false)} />
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
