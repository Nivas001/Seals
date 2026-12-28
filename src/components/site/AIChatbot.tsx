import { useState, useRef, useEffect, type FormEvent } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Link } from "@tanstack/react-router";
import {
  Sparkles,
  X,
  Send,
  Phone,
  Mail,
  MapPin,
  ExternalLink,
  MessageSquare,
  Bot,
  HelpCircle,
  CheckCircle2,
  ChevronRight,
  ArrowRight,
  CornerDownLeft,
} from "lucide-react";
import { getCategories, getContactInfo } from "@/lib/catalog";
import { useQuery } from "@tanstack/react-query";
import { ArkaLogoMark } from "@/components/ui/ArkaLogo";
import { slugify } from "@/data/items";
import { useChatbotOpen, chatbotState } from "@/data/chatbotState";

type ProductMatch = {
  name: string;
  categoryName: string;
  categorySlug: string;
  itemSlug: string;
  description: string;
};

type ChatMessage = {
  id: string;
  sender: "user" | "bot";
  text: string;
  contactCard?: boolean;
  products?: ProductMatch[];
  timestamp: string;
};

const QUICK_CHIPS = [
  { label: "📞 Contact a sales person", query: "give me ways to contact the person" },
  { label: "🥛 Hygienic dairy & food pumps", query: "recommend hygienic pumps for food and dairy" },
  { label: "⚙️ Seals for abrasive slurry", query: "what mechanical seals handle abrasive slurry?" },
  { label: "🌡️ FKM vs PTFE temperature limits", query: "explain temperature limits for fkm and ptfe gaskets" },
  { label: "📐 Request CAD drawings & pricing", query: "how do i request a quote or cad drawing?" },
];

export function AIChatbot() {
  const open = useChatbotOpen();
  const setOpen = chatbotState.setOpen;
  const [input, setInput] = useState("");
  const { data: categories = [] } = useQuery({
    queryKey: ["categories"],
    queryFn: () => getCategories(),
  });
  
  const { data: contactInfo } = useQuery({
    queryKey: ["contactInfo"],
    queryFn: () => getContactInfo(),
  });

  const phones = contactInfo?.phones?.length ? contactInfo.phones : ["+91 78069 36475"];
  const emails = contactInfo?.emails?.length ? contactInfo.emails : ["aarrkkaainternational@gmail.com"];
  const motto = contactInfo?.motto || "Integrated technology support";

  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "welcome-1",
      sender: "bot",
      text: `Hello! I am ASK ARKA. Our motto is: "${motto}"\n\nI can assist you with selecting process pumps, mechanical seals, elastomers, or connect you directly with our engineering sales team. How can I help you today?`,
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    },
  ]);
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    if (open) {
      scrollToBottom();
      const pending = chatbotState.getPendingQuery();
      if (pending) {
        chatbotState.clearPendingQuery();
        handleChipClick(pending);
      }
    }
  }, [open, messages, isTyping]);

  // Helper to find products from catalog
  function findProducts(keywords: string[], limit = 3): ProductMatch[] {
    const matches: ProductMatch[] = [];
    for (const cat of categories as any[]) {
      for (const item of cat.products || []) {
        const itemLower = item.name.toLowerCase();
        const catLower = cat.name.toLowerCase();
        const descLower = cat.description.toLowerCase();
        const isHit = keywords.some(
          (kw) =>
            itemLower.includes(kw) ||
            catLower.includes(kw) ||
            descLower.includes(kw),
        );
        if (isHit) {
          matches.push({
            name: item.name,
            categoryName: cat.name,
            categorySlug: cat.slug,
            itemSlug: item.slug,
            description: `Engineered ${item.name} for industrial duty in ${cat.name.toLowerCase()}.`,
          });
          if (matches.length >= limit) return matches;
        }
      }
    }
    return matches;
  }

  // Smart intent processing
  function processUserQuery(queryText: string): {
    reply: string;
    contactCard?: boolean;
    products?: ProductMatch[];
  } {
    const q = queryText.toLowerCase().trim();

    // 0. 404 / Missing page / Error solving / Leak
    if (
      q.includes("404") ||
      q.includes("not found") ||
      q.includes("missing") ||
      q.includes("error") ||
      q.includes("broken link") ||
      q.includes("what to do") ||
      q.includes("solve") ||
      q.includes("fix") ||
      q.includes("page gone") ||
      q.includes("leak") ||
      q.includes("doesn't exist") ||
      q.includes("cant find") ||
      q.includes("cannot find")
    ) {
      return {
        reply:
          "🛠️ **404 / Missing Part Remediation Protocol:**\n\nIt looks like you encountered a **404 Page Not Found** or are searching for a specialized component that isn't listed in our standard online index! Here is exactly how to solve it:\n\n1️⃣ **Search Our Master Categories:** We supply thousands of precision items. Browse all 12 core divisions directly at `/products`.\n2️⃣ **Direct Part Identification:** Type or paste your OEM model number, seal shaft size, or fluid application right here in this chat, and I will identify the exact metallurgical equivalent!\n3️⃣ **Custom Engineering & Fabrication:** If the component is obsolete or requires custom machining, our engineering team manufactures mechanical seals, elastomers, and process pumps to order. Contact sales below:",
        contactCard: true,
      };
    }

    // 1. Contact / Reach / Person / Phone / Email / WhatsApp / Address
    if (
      q.includes("contact") ||
      q.includes("call") ||
      q.includes("phone") ||
      q.includes("tel") ||
      q.includes("email") ||
      q.includes("mail") ||
      q.includes("whatsapp") ||
      q.includes("wa") ||
      q.includes("reach") ||
      q.includes("address") ||
      q.includes("location") ||
      q.includes("where") ||
      q.includes("office") ||
      q.includes("person") ||
      q.includes("human") ||
      q.includes("talk") ||
      q.includes("speak") ||
      q.includes("support") ||
      q.includes("sales") ||
      q.includes("number") ||
      q.includes("connect")
    ) {
      return {
        reply:
          "We offer multiple direct ways to connect with our technical sales engineers. Our team provides fast responses for custom sizing, pricing, and technical inquiries worldwide with service available globally:",
        contactCard: true,
      };
    }

    // 2. Quote / Pricing / CAD Drawings / Order / Buy
    if (
      q.includes("quote") ||
      q.includes("quotation") ||
      q.includes("price") ||
      q.includes("pricing") ||
      q.includes("cost") ||
      q.includes("drawing") ||
      q.includes("cad") ||
      q.includes("spec") ||
      q.includes("buy") ||
      q.includes("order") ||
      q.includes("purchase") ||
      q.includes("estimate")
    ) {
      return {
        reply:
          "We provide formal pricing quotations, CAD general arrangement drawings, and custom engineering specifications tailored to your exact duty conditions (pressure, temperature, fluid type).\n\nYou can attach any product directly to our online enquiry form, or reach out to sales immediately:",
        contactCard: true,
      };
    }

    // 3. Pumps
    if (
      q.includes("pump") ||
      q.includes("milk") ||
      q.includes("dosing") ||
      q.includes("slurry") ||
      q.includes("centrifugal") ||
      q.includes("monoblock") ||
      q.includes("fire") ||
      q.includes("vacuum") ||
      q.includes("submersible") ||
      q.includes("gear") ||
      q.includes("split case") ||
      q.includes("axial") ||
      q.includes("flow") ||
      q.includes("head")
    ) {
      const keywords = ["pump", "milk", "dosing", "slurry", "centrifugal", "fire", "vacuum"];
      const hitKws = keywords.filter((kw) => q.includes(kw));
      const products = findProducts(hitKws.length > 0 ? hitKws : ["pump"], 3);
      return {
        reply:
          "AARRKKAA sources and supplies heavy-duty process pumps for chemical, food processing, pharma, and utility duties. Here are top recommendations matching your inquiry:",
        products,
      };
    }

    // 4. Mechanical Seals
    if (
      q.includes("seal") ||
      q.includes("spring") ||
      q.includes("cartridge") ||
      q.includes("agitator") ||
      q.includes("bellow") ||
      q.includes("rotary") ||
      q.includes("union") ||
      q.includes("leak") ||
      q.includes("shaft") ||
      q.includes("pusher") ||
      q.includes("balanced")
    ) {
      const keywords = ["seal", "spring", "cartridge", "bellow", "rotary", "agitator"];
      const hitKws = keywords.filter((kw) => q.includes(kw));
      const products = findProducts(hitKws.length > 0 ? hitKws : ["seal", "spring"], 3);
      return {
        reply:
          "We specialize in engineered mechanical seals for pumps, agitators, and reactors—rated for temperatures up to 400°C and pressures up to 60 bar. Here are relevant seal assemblies:",
        products,
      };
    }

    // 5. Elastomers / Gaskets / O-Rings
    if (
      q.includes("gasket") ||
      q.includes("o-ring") ||
      q.includes("o ring") ||
      q.includes("elastomer") ||
      q.includes("fkm") ||
      q.includes("viton") ||
      q.includes("epdm") ||
      q.includes("ptfe") ||
      q.includes("silicone") ||
      q.includes("nbr") ||
      q.includes("rubber") ||
      q.includes("tri-clover") ||
      q.includes("temp") ||
      q.includes("heat") ||
      q.includes("acid") ||
      q.includes("chemical")
    ) {
      const products = findProducts(["gasket", "silicone", "o-ring", "elastomer"], 2);
      return {
        reply:
          "Here is our technical material compatibility guide:\n\n• **FKM (Viton):** High temp up to 200°C+, excellent for oils & aggressive acids.\n• **PTFE:** Universal chemical inertness, cryogenic to 260°C.\n• **EPDM:** Ideal for steam, hot water, alkali, and CIP/SIP loops.\n• **Silicone:** FDA & 3A food/pharma grade high-purity tubing and gaskets.\n\nHere are matching components in our catalog:",
        products,
      };
    }

    // 6. Hoses / Tubing / Pipes / Valves / Fittings / Steel / Bearings
    if (
      q.includes("hose") ||
      q.includes("tube") ||
      q.includes("tubing") ||
      q.includes("pipe") ||
      q.includes("valve") ||
      q.includes("nozzle") ||
      q.includes("coupling") ||
      q.includes("bearing") ||
      q.includes("steel") ||
      q.includes("fitting") ||
      q.includes("nylatron")
    ) {
      const keywords = ["hose", "tube", "valve", "nozzle", "coupling", "bearing", "steel", "nylatron"];
      const hitKws = keywords.filter((kw) => q.includes(kw));
      const products = findProducts(hitKws.length > 0 ? hitKws : ["valve", "hose"], 3);
      return {
        reply:
          "We supply precision engineered fittings, hoses, valves, and mechanical components for demanding process environments. Here are matching catalog items:",
        products,
      };
    }

    // 7. Greeting / About / Motto
    if (
      q.includes("hello") ||
      q.includes("hi") ||
      q.includes("hey") ||
      q.includes("good") ||
      q.includes("who") ||
      q.includes("about") ||
      q.includes("aarrkkaa") ||
      q.includes("motto") ||
      q.includes("help")
    ) {
      return {
        reply: `Hello! Welcome to AARRKKAA International. Our core motto is: "${motto}"\n\nI can help you size pumps, select mechanical seal materials, check chemical compatibility, or connect you with sales. What can I assist you with today?`,
      };
    }

    // 8. Fallback text search across catalog
    const words = q.split(/\s+/).filter((w) => w.length > 3);
    const fallbackProducts = findProducts(words, 3);
    if (fallbackProducts.length > 0) {
      return {
        reply: `I searched our technical catalog for "${queryText}" and found these matching equipment components:`,
        products: fallbackProducts,
      };
    }

    // Absolute fallback -> show contact card
    return {
      reply: `I want to ensure you receive 100% accurate engineering advice for "${queryText}". While I couldn't find an exact match in our standard online catalog, our technical specialists design custom assemblies for specialized process requirements! Let's connect you with an engineer right now:`,
      contactCard: true,
    };
  }

  function handleSend(e: FormEvent) {
    e.preventDefault();
    if (!input.trim() || isTyping) return;

    const userText = input.trim();
    setInput("");

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      sender: "user",
      text: userText,
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    };

    setMessages((prev) => [...prev, userMsg]);
    setIsTyping(true);

    setTimeout(() => {
      const res = processUserQuery(userText);
      const botMsg: ChatMessage = {
        id: `bot-${Date.now()}`,
        sender: "bot",
        text: res.reply,
        contactCard: res.contactCard,
        products: res.products,
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      };
      setMessages((prev) => [...prev, botMsg]);
      setIsTyping(false);
    }, 500);
  }

  function handleChipClick(queryText: string) {
    if (isTyping) return;
    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      sender: "user",
      text: queryText,
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    };
    setMessages((prev) => [...prev, userMsg]);
    setIsTyping(true);

    setTimeout(() => {
      const res = processUserQuery(queryText);
      const botMsg: ChatMessage = {
        id: `bot-${Date.now()}`,
        sender: "bot",
        text: res.reply,
        contactCard: res.contactCard,
        products: res.products,
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      };
      setMessages((prev) => [...prev, botMsg]);
      setIsTyping(false);
    }, 500);
  }

  return (
    <div id="ai-chatbot-widget" className="fixed bottom-6 left-4 sm:left-6 z-50 flex flex-col items-start font-sans">
      <AnimatePresence>
        {open && (
          <motion.div
            key="chat-modal"
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            transition={{ type: "spring", damping: 25, stiffness: 300 }}
            className="mb-3 w-[calc(100vw-32px)] sm:w-[380px] md:w-[400px] h-[520px] max-h-[80dvh] rounded-2xl border-2 border-brass/50 bg-surface/95 backdrop-blur-xl shadow-[0_25px_50px_-12px_rgba(0,0,0,0.4)] flex flex-col overflow-hidden text-ink"
          >
            {/* Header */}
            <div className="flex items-center justify-between bg-gradient-to-r from-brass/25 via-brass/15 to-surface px-4 py-3 text-ink border-b border-brass/40">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-surface border border-hairline shadow-xs p-0.5">
                  <ArkaLogoMark size={28} />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 font-display text-sm font-bold tracking-tight text-ink truncate">
                    <span>ASK ARKA</span>
                    <Sparkles className="h-3.5 w-3.5 text-brass shrink-0 animate-pulse" />
                  </div>
                  <div className="flex items-center gap-1.5 text-[11px] text-ink/75 font-medium">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-ping" />
                    <span>Integrated Process Support • Online</span>
                  </div>
                </div>
              </div>
              <button
                onClick={() => setOpen(false)}
                className="grid h-11 w-11 place-items-center rounded-lg text-ink/70 hover:bg-brass/20 hover:text-ink transition-colors"
                aria-label="Close ASK ARKA"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Message History */}
            <div className="flex-1 overflow-y-auto overscroll-contain p-4 space-y-3.5 text-xs">
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex flex-col ${msg.sender === "user" ? "items-end" : "items-start"}`}
                >
                  <div
                    className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 leading-relaxed shadow-2xs ${
                      msg.sender === "user"
                        ? "bg-gradient-to-br from-brass/30 via-brass/20 to-brass/10 border border-brass/40 text-ink rounded-br-2xs font-bold"
                        : "bg-background/90 border border-hairline text-ink rounded-bl-2xs font-normal"
                    }`}
                  >
                    <div className="whitespace-pre-wrap">{msg.text}</div>

                    {/* Contact Card Render */}
                    {msg.contactCard && (
                      <div className="mt-3 space-y-2 border-t border-hairline pt-3 text-ink font-sans">
                        <div className="text-[10px] font-bold uppercase tracking-wider text-brass">
                          Direct Contact Channels
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                          <a
                            href={`tel:${phones[0].replace(/\s+/g, "")}`}
                            className="flex items-center gap-2 rounded-xl border border-hairline bg-surface p-2 text-xs font-bold text-ink hover:border-brass hover:bg-brass/10 transition-colors"
                          >
                            <Phone className="h-3.5 w-3.5 text-brass shrink-0" />
                            <span className="truncate">{phones[0]}</span>
                          </a>
                          <a
                            href="https://wa.me/917806936475"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-2 text-xs font-bold text-emerald-800 dark:text-emerald-300 hover:bg-emerald-500/20 transition-colors"
                          >
                            <span className="h-2 w-2 rounded-full bg-emerald-500 shrink-0" />
                            <span>WhatsApp Sales</span>
                          </a>
                        </div>
                        <a
                          href={`mailto:${emails[0]}`}
                          className="flex items-center gap-2 rounded-xl border border-hairline bg-surface p-2 text-xs font-medium text-ink hover:border-brass hover:bg-brass/10 transition-colors"
                        >
                          <Mail className="h-3.5 w-3.5 text-brass shrink-0" />
                          <span className="truncate">{emails[0]}</span>
                        </a>
                        <div className="flex items-start gap-2 rounded-xl bg-surface/60 p-2 text-[11px] text-muted-foreground border border-hairline/60">
                          <MapPin className="h-3.5 w-3.5 text-brass shrink-0 mt-0.5" />
                          <span>Hosur (HQ) &amp; Marakanam (Branch &amp; Manufacturing), Tamil Nadu — Service available globally</span>
                        </div>
                        <Link
                          to="/contact"
                          onClick={() => setOpen(false)}
                          className="mt-1 flex items-center justify-center gap-1.5 w-full rounded-xl bg-brass px-3 py-2 text-xs font-bold text-white shadow-2xs hover:bg-brass/90 transition-colors"
                        >
                          <span>Open Formal Enquiry Form</span>
                          <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                      </div>
                    )}

                    {/* Recommended Products Render */}
                    {msg.products && msg.products.length > 0 && (
                      <div className="mt-3 space-y-2 border-t border-hairline pt-3">
                        <div className="text-[10px] font-bold uppercase tracking-wider text-brass">
                          Matching Equipment
                        </div>
                        <div className="space-y-2">
                          {msg.products.map((prod) => (
                            <div
                              key={prod.name}
                              className="rounded-xl border border-hairline bg-surface/80 p-2.5 hover:border-brass/40 transition-colors"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-display font-bold text-ink truncate text-xs">
                                  {prod.name}
                                </span>
                                <span className="rounded-full bg-brass/15 border border-brass/30 px-2 py-0.5 text-[11px] font-bold text-ink shrink-0">
                                  {prod.categoryName}
                                </span>
                              </div>
                              <p className="mt-1 text-[11px] text-muted-foreground line-clamp-2">
                                {prod.description}
                              </p>
                              <div className="mt-2 flex items-center gap-2 pt-1">
                                <Link
                                  to="/products/$category/$item"
                                  params={{
                                    category: prod.categorySlug,
                                    item: prod.itemSlug,
                                  }}
                                  onClick={() => setOpen(false)}
                                  className="flex-1 flex items-center justify-center gap-1 rounded-lg border border-hairline bg-background py-2 text-[11px] font-bold text-ink hover:border-ink/40 transition-colors"
                                >
                                  <span>View Specs</span>
                                  <ChevronRight className="h-3 w-3" />
                                </Link>
                                <Link
                                  to="/contact"
                                  search={{
                                    product: prod.name,
                                    category: prod.categoryName,
                                  }}
                                  onClick={() => setOpen(false)}
                                  className="flex-1 flex items-center justify-center gap-1 rounded-lg bg-brass/20 border border-brass/40 py-2 text-[11px] font-bold text-ink hover:bg-brass hover:text-white transition-colors"
                                >
                                  <span>Get Quote ⚡</span>
                                </Link>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                  <span className="mt-1 px-1 text-[11px] text-muted-foreground/70 font-medium">
                    {msg.timestamp}
                  </span>
                </div>
              ))}
              {isTyping && (
                <div className="flex items-center gap-1.5 bg-background border border-hairline rounded-2xl px-3.5 py-2.5 w-fit text-muted-foreground text-xs shadow-2xs">
                  <Bot className="h-3.5 w-3.5 text-brass animate-spin" />
                  <span>Searching catalog specifications…</span>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Quick Prompt Chips */}
            <div className="border-t border-hairline/60 bg-surface/50 px-3 py-2 overflow-x-auto">
              <div className="flex items-center gap-1.5 w-max">
                {QUICK_CHIPS.map((chip) => (
                  <button
                    key={chip.label}
                    onClick={() => handleChipClick(chip.query)}
                    className="rounded-full border border-hairline bg-background px-3 py-2 text-[11px] font-semibold text-ink/80 shadow-2xs hover:border-brass hover:bg-brass/10 hover:text-ink transition-all whitespace-nowrap"
                  >
                    {chip.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Input Bar */}
            <form onSubmit={handleSend} className="border-t border-hairline bg-background p-2.5 flex items-center gap-2">
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask about pumps, seals, or contact ways…"
                className="min-w-0 flex-1 rounded-xl border border-input bg-surface px-3 py-2 text-base md:text-xs text-ink placeholder:text-muted-foreground focus:border-brass focus:outline-none focus:ring-1 focus:ring-brass transition-all"
              />
              <button
                type="submit"
                disabled={!input.trim() || isTyping}
                className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-brass text-white font-bold shadow-2xs hover:bg-brass/90 disabled:opacity-40 transition-colors"
                aria-label="Send message"
              >
                <Send className="h-4 w-4" />
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Floating Toggle Button (Hidden on Mobile) */}
      <motion.button
        onClick={() => setOpen((prev) => !prev)}
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        className="group relative hidden md:flex items-center gap-2.5 rounded-full border-2 border-brass/70 bg-surface/95 backdrop-blur-md px-4 py-3 text-ink shadow-[0_8px_25px_-5px_rgba(217,119,6,0.3)] transition-all hover:border-brass hover:bg-white hover:shadow-[0_12px_35px_-5px_rgba(217,119,6,0.5)]"
        aria-label="Toggle ASK ARKA Chatbot"
      >
        <span className="grid h-6 w-6 place-items-center rounded-full bg-brass text-white font-bold shadow-2xs">
          {open ? <X className="h-3.5 w-3.5" /> : <Sparkles className="h-3.5 w-3.5 animate-pulse" />}
        </span>
        <span className="text-xs font-bold tracking-wide uppercase text-ink">
          {open ? "Close" : "ASK ARKA"}
        </span>
        {!open && (
          <span className="absolute -top-1 -right-1 flex h-3 w-3">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-brass opacity-75"></span>
            <span className="relative inline-flex rounded-full h-3 w-3 bg-brass"></span>
          </span>
        )}
      </motion.button>
    </div>
  );
}
