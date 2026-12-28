import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import {
  Phone,
  Mail,
  MapPin,
  Clock,
  Send,
  Linkedin,
  Instagram,
  MessageCircle,
  Sparkles,
  ArrowUpRight,
} from "lucide-react";
import { Navbar } from "@/components/site/Navbar";
import { Footer } from "@/components/site/Footer";
import { FaqSection } from "@/components/site/FaqSection";
import { TrustPoints } from "@/components/site/TrustPoints";
import { QuickContact, WhatHappensNext } from "@/components/contact/ContactExtras";
import { VerifiedSupplierBadge } from "@/components/site/VerifiedSupplierBadge";
import { GlowCard } from "@/components/ui/GlowCard";
import { Input } from "@/components/base/input/input";
import { toast } from "sonner";
import { chatbotState } from "@/data/chatbotState";
import { sendContactEmail } from "@/lib/email";
import { PhotoAttach, toAttachments, type Picked } from "@/components/contact/PhotoAttach";
import { subscribeToNewsletter } from "@/lib/newsletter";
import { getCategories, getContactInfo } from "@/lib/catalog";
import { CATEGORIES, getOfficeLocations } from "@/data/catalog";

type ContactSearch = {
  category?: string;
  product?: string;
  subject?: string;
};

export const Route = createFileRoute("/contact")({
  validateSearch: (search: Record<string, unknown>): ContactSearch => ({
    category: typeof search.category === "string" ? search.category : undefined,
    product: typeof search.product === "string" ? search.product : undefined,
    subject: typeof search.subject === "string" ? search.subject : undefined,
  }),
  head: () => ({
    meta: [
      { title: "Contact AARRKKAA International — Seals, Pumps & Spares Supplier in Hosur & Marakanam" },
      {
        name: "description",
        content:
          "Buy mechanical seals, pumps, bearings and industrial spares in Hosur and Marakanam, Tamil Nadu. Call +91 78069 36475 or send a spec, drawing or photo; we reply within one working day.",
      },
      { property: "og:title", content: "Contact AARRKKAA International" },
      {
        property: "og:description",
        content:
          "Corporate enquiries, product quotes and support for AARRKKAA International (Hosur Head Office & Marakanam Branch Office & Manufacturing Unit).",
      },
    ],
  }),
  loader: async () => {
    const [categories, contactInfo] = await Promise.all([
      getCategories().catch(() => CATEGORIES),
      getContactInfo().catch(() => null),
    ]);
    return { categories: categories?.length ? categories : CATEGORIES, contactInfo };
  },
  component: ContactPage,
});

function ContactPage() {
  const { contactInfo } = Route.useLoaderData();
  const locations = getOfficeLocations(contactInfo?.address);
  const [activeMapId, setActiveMapId] = useState<string>(locations[0].id);
  const activeMapLocation =
    locations.find((loc) => loc.id === activeMapId) ?? locations[0];

  return (
    <div className="min-h-screen bg-background text-ink">
      <Navbar />
      <main className="overflow-x-clip pt-28 sm:pt-32">
        <section className="mx-auto max-w-7xl px-4 sm:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center justify-between">
            <div className="lg:col-span-7 max-w-2xl">
              <div className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                <span className="h-1.5 w-1.5 rounded-full bg-brass" /> Get in touch
              </div>
              <h1
                className="mt-4 font-display font-black leading-[0.95] tracking-[-0.035em] text-ink text-balance"
                style={{ fontSize: "clamp(2rem, 8vw, 4.75rem)" }}
              >
                Request a quote.
                <br />
                <span className="italic text-brass">We&rsquo;ll match the part.</span>
              </h1>
              <p className="mt-5 max-w-xl text-base leading-relaxed text-muted-foreground">
                Call, WhatsApp or email us directly, or fill in the enquiry form
                below. Attach whatever you have: a part number, a drawing or a photo.
              </p>
            </div>
            <div className="hidden sm:flex lg:col-span-5 justify-center lg:justify-end">
              <VerifiedSupplierBadge />
            </div>
          </div>

          <div className="mt-10"><QuickContact /></div>

          {/* Bento grid */}
          <div className="mt-12 grid gap-5 lg:grid-cols-2">
            <CorporateCard className="order-2 lg:order-1 h-full" contactInfo={contactInfo} />
            <InquiryCard className="order-1 lg:order-2 h-full" />
            <FollowCard className="order-3 h-full" />
            <NewsletterCard className="order-4 h-full" />
          </div>
          <TrustPoints className="mt-5" />
        </section>

        {/* Map */}
        <section className="mx-auto mt-16 max-w-7xl px-4 sm:mt-24 sm:px-8">
          <div className="overflow-hidden rounded-[1.75rem] border border-hairline bg-surface shadow-soft">
            <div className="flex flex-wrap items-center justify-between gap-4 px-6 py-5 sm:px-8">
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-[0.16em] text-brass">
                  {activeMapLocation.label}
                </div>
                <div className="mt-1 font-display text-xl font-black tracking-tight text-ink">
                  {activeMapLocation.heading}
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <div
                  role="tablist"
                  aria-label="Map location"
                  className="inline-flex flex-wrap gap-1 rounded-2xl sm:rounded-full border border-hairline bg-background p-1"
                >
                  {locations.map((loc) => {
                    const isActive = loc.id === activeMapLocation.id;
                    return (
                      <button
                        key={loc.id}
                        type="button"
                        role="tab"
                        aria-selected={isActive}
                        onClick={() => setActiveMapId(loc.id)}
                        className={`cursor-pointer rounded-full px-3 py-1.5 text-xs font-bold transition ${
                          isActive
                            ? "bg-ink text-background shadow-2xs"
                            : "text-ink/70 hover:text-ink"
                        }`}
                      >
                        {loc.label} · {loc.shortCity}
                      </button>
                    );
                  })}
                </div>
                <a
                  href={activeMapLocation.mapsUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-block py-2 text-xs font-semibold uppercase tracking-[0.14em] text-ink/70 hover:text-ink"
                >
                  Open in Maps →
                </a>
              </div>
            </div>
            <iframe
              key={activeMapLocation.id}
              title={`AARRKKAA International — ${activeMapLocation.shortCity} ${activeMapLocation.label.toLowerCase()} map`}
              src={activeMapLocation.embedUrl}
              className="h-64 sm:h-80 w-full border-t border-hairline"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
            />
          </div>
        </section>
      </main>
      <WhatHappensNext />
      <FaqSection className="mt-20 sm:mt-28 mb-8" />
      <Footer />
    </div>
  );
}

/* ---------- Cards ---------- */

function CardShell({
  eyebrow,
  title,
  children,
  className = "",
}: {
  eyebrow: string;
  title: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <GlowCard containerClassName={className}>
      <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-brass">
        {eyebrow}
      </div>
      <h2 className="mt-2 font-display text-2xl font-black leading-tight tracking-tight text-ink sm:text-3xl">
        {title}
      </h2>
      <div className="mt-6">{children}</div>
    </GlowCard>
  );
}

function InfoRow({
  icon: Icon,
  label,
  children,
}: {
  icon: typeof Phone;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-start gap-4 py-3">
      <span
        className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-brass/10 backdrop-blur-md border border-brass/20 text-brass shadow-sm"
      >
        <Icon className="h-5 w-5" strokeWidth={1.5} />
      </span>
      <div className="min-w-0">
        <div className="text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
          {label}
        </div>
        <div className="mt-1 text-sm font-medium text-ink">{children}</div>
      </div>
    </div>
  );
}

function CorporateCard({ className, contactInfo }: { className?: string; contactInfo?: any }) {
  const defaultPhones = ["+91 78069 36475", "+91 99945 37470"];
  const defaultEmails = ["aarrkkaainternational@gmail.com", "salesaarrkkaa@gmail.com"];
  const phones = contactInfo?.phones?.length ? contactInfo.phones : defaultPhones;
  const emails = contactInfo?.emails?.length ? contactInfo.emails : defaultEmails;
  const tagline = contactInfo?.tagline || "Integrated technology support";
  const locations = getOfficeLocations(contactInfo?.address);

  return (
    <CardShell eyebrow="Corporate" title="AARRKKAA INTERNATIONAL" className={className}>
      <p className="-mt-3 text-sm text-muted-foreground">
        {tagline} · Assist &amp; Deliver
      </p>
      <div className="mt-4 divide-y divide-hairline">
        <InfoRow icon={Phone} label="Call">
          <div className="flex flex-col">
            {phones.map((p: string) => (
              <a
                key={p}
                href={`tel:${p.replace(/\s/g, "")}`}
                className="inline-block py-2 hover:text-brass"
              >
                {p}
              </a>
            ))}
          </div>
        </InfoRow>
        <InfoRow icon={Mail} label="Email">
          <div className="flex flex-col">
            {emails.map((e: string) => (
              <a
                key={e}
                href={`mailto:${e}`}
                className="inline-block break-all py-2 hover:text-brass"
              >
                {e}
              </a>
            ))}
          </div>
        </InfoRow>
        {locations.map((loc) => (
          <InfoRow key={loc.id} icon={MapPin} label={loc.label}>
            <div>
              {loc.lines.map((line, idx) => (
                <span key={line}>
                  {line}
                  {idx < loc.lines.length - 1 && <br />}
                </span>
              ))}
            </div>
            <a
              href={loc.mapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-1.5 inline-flex items-center gap-1 py-1 text-xs font-bold uppercase tracking-wider text-brass hover:underline"
            >
              <span>View on Google Maps</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </a>
          </InfoRow>
        ))}
        <InfoRow icon={Clock} label="Response time">
          Within 24 hours on business days.
        </InfoRow>
        <InfoRow icon={Sparkles} label="24/7 AI Support">
          <div className="flex flex-col gap-1.5">
            <span className="text-muted-foreground">Get instant answers &amp; technical guidance anytime.</span>
            <button
              onClick={() => chatbotState.setOpen(true)}
              className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-brass hover:underline w-fit cursor-pointer py-2"
            >
              <span>Launch ASK ARKA</span>
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
            </button>
          </div>
        </InfoRow>
      </div>
    </CardShell>
  );
}

const inputBase =
  "w-full rounded-xl border border-hairline bg-background px-3 py-2.5 text-base sm:text-sm sm:px-4 sm:py-3 text-ink placeholder:text-muted-foreground/70 shadow-inner outline-none transition focus:border-ink/40 focus:ring-2 focus:ring-brass/30";

const labelBase =
  "text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground";

function InquiryCard({ className }: { className?: string }) {
  const [submitting, setSubmitting] = useState(false);
  const [photos, setPhotos] = useState<Picked[]>([]);
  const search = Route.useSearch();

  const { categories } = Route.useLoaderData();
  
  // Look up detailed item specifications if a product is selected
  let productDetail = null;

  const defaultCategory = search.category || (productDetail?.category.name ?? "");
  const defaultSubject = search.product
    ? `Quote Request: ${search.product}`
    : search.subject || "";
  const defaultMessage = search.product
    ? `I would like to request a quotation for:\n\n• Product: ${search.product}\n• Category: ${defaultCategory || "General"}\n\n[Please specify required quantity, duty conditions, or operating parameters below]:\n`
    : "";

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    const name = String(data.get("name") ?? "").trim();
    const email = String(data.get("email") ?? "").trim();
    const message = String(data.get("message") ?? "").trim();

    if (!name || name.length > 100) {
      toast.error("Please enter a valid name (up to 100 characters).");
      return;
    }
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      toast.error("Please enter a valid corporate email address.");
      return;
    }
    if (!message || message.length > 3000) {
      toast.error("Please provide enquiry details (up to 3000 characters).");
      return;
    }

    setSubmitting(true);
    const subject = String((data.get("subject") ?? defaultSubject) || "Enquiry");
    const category = String(data.get("category") ?? "");

    // Photos or drawings of the part (photos are resized in the browser first).
    let attachments: { filename: string; content: string }[] | undefined;
    if (photos.length) {
      try {
        attachments = await toAttachments(photos);
      } catch (err) {
        console.error("Error reading attachment:", err);
        toast.error(err instanceof Error ? err.message : "Couldn't read one of the files. Please try again.");
        setSubmitting(false);
        return;
      }
    }

    try {
      const response = await sendContactEmail({
        data: {
          name,
          email,
          category,
          subject,
          message,
          attachments,
        }
      });

      if (response.success) {
        toast.success(
          response.mock
            ? "Inquiry logged in dev console (Mock Mode)"
            : "Inquiry submitted successfully!",
        );
        if (response.mock) {
          toast.info("Check server terminal to view the logged email body.");
        }
        form.reset();
        setPhotos([]);
      } else {
        toast.error(response.error || "Failed to send email. Please try again.");
      }
    } catch (error) {
      console.error("Submission error:", error);
      toast.error("An unexpected error occurred. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <CardShell eyebrow="Enquiry" title="Send us a request" className={className}>
      {(search.product || search.category) && (
        <div className="mb-6 rounded-2xl border border-brass/40 bg-gradient-to-br from-brass/15 via-brass/5 to-surface p-4 sm:p-5 shadow-2xs">
          <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
            <div className="flex items-center gap-3 sm:gap-3.5 min-w-0">
              <div className="grid h-9 w-9 sm:h-10 sm:w-10 shrink-0 place-items-center rounded-xl bg-brass/10 backdrop-blur-md border border-brass/20 shadow-sm text-brass font-bold">
                <Sparkles className="h-4.5 w-4.5 sm:h-5 sm:w-5" strokeWidth={1.5} />
              </div>
              <div className="min-w-0">
                <div className="text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.14em] text-brass">
                  Quotation Request Attached
                </div>
                <div className="mt-0.5 font-display text-base sm:text-lg font-bold text-ink flex flex-wrap items-center gap-2">
                  <span className="break-words min-w-0">{search.product || search.category}</span>
                  {(search.category || productDetail?.category.name) && (
                    <span className="rounded-full border border-brass/30 bg-brass/15 px-2.5 py-0.5 text-[11px] font-semibold text-ink">
                      {search.category || productDetail?.category.name}
                    </span>
                  )}
                </div>
              </div>
            </div>
            <Link
              to="/catalog"
              className="shrink-0 text-xs font-bold text-muted-foreground hover:text-brass underline decoration-dotted transition-colors"
            >
              Browse Catalog
            </Link>
          </div>
        </div>
      )}
      <form
        key={defaultSubject + defaultCategory}
        className="grid gap-3 sm:gap-4"
        onSubmit={onSubmit}
        noValidate
      >
        <div className="grid gap-3 sm:gap-4 sm:grid-cols-2">
          <div className="min-w-0">
            <label htmlFor="name" className={labelBase}>
              Name
            </label>
            <input
              id="name"
              name="name"
              required
              maxLength={100}
              placeholder="Full name"
              autoComplete="name"
              className={`mt-2 ${inputBase}`}
            />
          </div>
          <div className="min-w-0">
            <label htmlFor="email" className={labelBase}>
              Email
            </label>
            <input
              id="email"
              name="email"
              type="email"
              required
              maxLength={255}
              placeholder="you@company.com"
              autoComplete="email"
              inputMode="email"
              autoCapitalize="none"
              spellCheck={false}
              className={`mt-2 ${inputBase}`}
            />
          </div>
        </div>

        <div className="grid gap-3 sm:gap-4 sm:grid-cols-2">
          <div className="min-w-0">
            <label htmlFor="category" className={labelBase}>
              Product category
            </label>
            <select
              id="category"
              name="category"
              defaultValue={defaultCategory}
              className={`mt-2 ${inputBase} appearance-none`}
            >
              <option value="" disabled>
                Select a category
              </option>
              {categories.map((c) => (
                <option key={c.slug} value={c.name}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <div className="min-w-0">
            <label htmlFor="subject" className={labelBase}>
              Subject
            </label>
            <input
              id="subject"
              name="subject"
              defaultValue={defaultSubject}
              maxLength={140}
              placeholder="Purpose of enquiry"
              className={`mt-2 ${inputBase}`}
            />
          </div>
        </div>

        <div>
          <label htmlFor="message" className={labelBase}>
            Message
          </label>
          <textarea
            id="message"
            name="message"
            defaultValue={defaultMessage}
            required
            rows={4}
            maxLength={2000}
            placeholder="Share your duty conditions, drawing numbers or part specs…"
            className={`mt-2 ${inputBase} resize-y`}
          />
        </div>

        <PhotoAttach value={photos} onChange={setPhotos} />

        <button
          type="submit"
          disabled={submitting}
          className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-full bg-ink px-6 py-3.5 text-sm font-semibold uppercase tracking-[0.12em] text-background transition hover:bg-ink/85 disabled:opacity-60 sm:w-auto sm:self-start"
        >
          <Send className="h-4 w-4" />
          {submitting ? "Sending…" : "Submit inquiry"}
        </button>
      </form>
    </CardShell>
  );
}

function FollowCard({ className }: { className?: string }) {
  return (
    <CardShell eyebrow="Connect" title="Follow our journey" className={className}>
      <p className="-mt-3 text-sm text-muted-foreground">
        Stay updated with our latest product launches, industry insights and
        corporate news from the shop floor.
      </p>
      <div className="mt-6 grid grid-cols-3 gap-2 sm:flex sm:flex-wrap sm:gap-3">
        {[
          { href: "https://www.linkedin.com/", label: "LinkedIn", Icon: Linkedin },
          { href: "https://www.instagram.com/", label: "Instagram", Icon: Instagram },
          { href: "https://wa.me/917806936475", label: "WhatsApp", Icon: MessageCircle },
        ].map(({ href, label, Icon }) => (
          <a
            key={label}
            href={href}
            target="_blank"
            rel="noreferrer"
            aria-label={label}
            className="group relative flex flex-col sm:flex-row items-center justify-center gap-1.5 sm:gap-3 overflow-hidden rounded-xl sm:rounded-2xl border border-hairline bg-background p-2.5 sm:px-5 sm:py-3 text-[11px] sm:text-sm font-semibold text-ink transition-all duration-300 hover:-translate-y-0.5 hover:border-brass/50 hover:shadow-lg hover:shadow-brass/10"
          >
            <span
              aria-hidden
              className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-brass/15 to-transparent transition-transform duration-700 ease-out group-hover:translate-x-full"
            />
            <span
              className="relative grid h-7 w-7 sm:h-9 sm:w-9 place-items-center rounded-lg bg-brass/10 backdrop-blur-md border border-brass/20 text-brass shadow-sm transition-transform duration-300 ease-out group-hover:scale-110 group-hover:rotate-[-6deg]"
            >
              <Icon className="h-3.5 w-3.5 sm:h-4 sm:w-4 transition-transform duration-300 group-hover:scale-110" strokeWidth={1.5} />
            </span>
            <span className="relative transition-colors duration-300 group-hover:text-brass text-center leading-none">
              {label}
            </span>
          </a>
        ))}
      </div>
    </CardShell>
  );
}

function NewsletterCard({ className = "" }: { className?: string }) {
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);

  async function onSubscribe(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const trimmed = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed) || trimmed.length > 255) {
      toast.error("Please enter a valid email address.");
      return;
    }
    setBusy(true);
    try {
      const response = await subscribeToNewsletter({ data: { email: trimmed } });
      if (response.success) {
        toast.success("Subscribed — thanks for following AARRKKAA.");
        setEmail("");
      } else {
        toast.error(response.error || "Failed to subscribe. Please try again.");
      }
    } catch (error) {
      toast.error("An unexpected error occurred. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={`relative flex flex-col h-full overflow-hidden rounded-[1.5rem] border border-hairline bg-surface p-5 text-ink shadow-soft sm:rounded-[1.75rem] sm:p-8 ${className}`}>
      <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-brass">
        Newsletter
      </div>
      <h2 className="mt-2 font-display text-2xl font-black leading-tight tracking-tight text-ink sm:text-3xl">
        Stay updated
      </h2>
      <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
        Get technical articles, catalog updates and enterprise offers delivered
        directly to your inbox.
      </p>
      <form onSubmit={onSubscribe} className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-start">
        <div className="flex-1 min-w-0">
          <Input
            isRequired
            icon={Mail}
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            label="Email"
            hint="We will not share your email with anyone."
            placeholder="you@company.com"
            autoComplete="email"
            inputMode="email"
            tooltip="Receive product updates and offers."
            maxLength={255}
          />
        </div>
        <button
          type="submit"
          disabled={busy}
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-ink px-6 py-3 text-sm font-semibold uppercase tracking-[0.12em] text-background transition hover:bg-ink/85 disabled:opacity-60 sm:mt-7"
        >
          {busy ? "…" : "Subscribe"}
        </button>
      </form>
      <p className="mt-3 text-[11px] text-muted-foreground">
        No spam. Unsubscribe at any time.
      </p>
    </div>
  );
}
