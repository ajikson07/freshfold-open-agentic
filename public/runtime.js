// Browser runtime for the FreshFold agent network.
// Loads and validates agent-manifest.json + the resolved network JSON,
// then runs the front agent in the browser. Grounded demo mode needs no key.
// Optional BYOK: visitor key stays in this browser and goes only to their router.
import { CATALOG, DELIVERY_FEE, FREE_DELIVERY_OVER, SERVICES, AREAS, SLOTS, naira } from "./catalog.js";
import { getServices, checkAvailability, quoteBooking, validateBooking, makeReference } from "./booking-core.js";

export async function loadNetwork(base = ".") {
  const manifest = await (await fetch(base + "/agent-manifest.json")).json();
  const entry = manifest.networks?.[0];
  if (!entry?.name || !entry?.front_man || !entry?.hocon) throw new Error("Manifest is missing name, front_man or hocon.");
  const network = await (await fetch(new URL(entry.hocon, new URL(base + "/", location.href)))).json();
  const names = (network.tools || []).map((t) => t.name);
  if (new Set(names).size !== names.length) throw new Error("Duplicate agent names in network.");
  if (!names.includes(entry.front_man)) throw new Error("Front agent not found in network.");
  for (const t of network.tools) for (const ref of t.tools || []) {
    if (typeof ref === "string" && !names.includes(ref) && !ref.startsWith("website_") && !ref.startsWith("http"))
      throw new Error("Unknown agent reference: " + ref);
  }
  return { manifest, entry, network };
}

const store = {
  get bookings() { try { return JSON.parse(localStorage.getItem("freshfold-bookings") || "[]"); } catch { return []; } },
  save(b) { const all = this.bookings; all.push(b); localStorage.setItem("freshfold-bookings", JSON.stringify(all)); },
  find(ref) { return this.bookings.find((b) => b.reference === ref); },
};

export const siteActions = {
  website_get_services: async () => getServices(),
  website_check_availability: async ({ date }) => checkAvailability(date),
  website_quote_booking: async ({ service_id, quantity }) => quoteBooking(service_id, quantity),
  website_create_booking: async (b) => {
    const v = validateBooking(b);
    if (!v.ok) return v;
    const booking = { ...b, reference: makeReference(b), total: v.quote.total, status: "confirmed", created_via: "agent" };
    store.save(booking);
    return { ok: true, booking };
  },
  website_get_booking: async ({ reference }) => {
    const b = store.find(String(reference).toUpperCase());
    return b ? { ok: true, booking: b } : { ok: false, reason: "No booking with that reference on this browser. Bookings made through the API live on the server." };
  },
};

function parseIntent(text) {
  const t = text.toLowerCase();
  const service = SERVICES.find((s) => t.includes(s.name.toLowerCase()) || t.includes(s.id.replace("-", " "))) || SERVICES.find((s) =>
    (s.id === "wash-fold" && /wash.*fold|laundry bag/.test(t)) ||
    (s.id === "wash-iron" && /\biron(?:ing)?\b|\bpress(?:ed|ing)?\b/.test(t)) ||
    (s.id === "dry-clean" && /dry clean|agbada|suit/.test(t)) ||
    (s.id === "express" && /express|same day|urgent/.test(t)) ||
    (s.id === "bedding" && /duvet|bedding|bed ?sheet|curtain/.test(t)));
  const qtyMatch = t.match(/(\d+|one|two|three|four|five|six|seven|eight|nine|ten)\s+(bags?|pieces?|sets?|shirts?|suits?|duvets?)/) || t.match(/\bfor\s+(\d+|one|two|three|four|five)\b(?!\s*(am|pm|:))/);
  const words = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10 };
  const quantity = qtyMatch ? (words[qtyMatch[1]] || parseInt(qtyMatch[1])) : 1;
  const area = AREAS.find((a) => t.includes(a.toLowerCase()));
  const timeMatch = t.match(/\b(\d{1,2})(?::(\d{2}))?\s*(am|pm)\b/) || t.match(/\b(08|10|12|14|16|18):00\b/);
  let time = null;
  if (timeMatch) { let h = parseInt(timeMatch[1]); if (timeMatch[2] === "pm" && h < 12) h += 12; time = String(h).padStart(2, "0") + ":00"; }
  const nameMatch = text.match(/my name is ([A-Za-z]+(?: [A-Za-z]+)?)/i);
  let date = null;
  const iso = t.match(/\d{4}-\d{2}-\d{2}/);
  if (iso) date = iso[0];
  else {
    const d = new Date(); if (/tomorrow/.test(t)) d.setDate(d.getDate() + 1);
    const days = ["sunday","monday","tuesday","wednesday","thursday","friday","saturday"];
    const di = days.findIndex((x) => t.includes(x));
    if (di >= 0) { let add = (di - d.getDay() + 7) % 7; if (add === 0) add = 7; d.setDate(d.getDate() + add); }
    date = d.toISOString().slice(0, 10);
  }
  return { service, quantity, area, time, date, name: nameMatch?.[1], raw: text };
}

export class FreshFoldAgent {
  constructor() { this.pending = null; this.draft = null; this.trace = []; }
  async ask(text) {
    const t = text.trim().toLowerCase();
    const log = (step) => this.trace.push(step);
    if (this.pending && /^(yes|confirm|go ahead|book it|correct)/.test(t)) {
      const b = this.pending; this.pending = null;
      log("site_action website_create_booking " + JSON.stringify(b));
      const r = await siteActions.website_create_booking(b);
      if (!r.ok) return { reply: "I could not save that booking. " + r.reason, trace: this.trace };
      return { reply: `Booked, ${b.customer_name}. Reference ${r.booking.reference}. We will pick up ${b.quantity} x ${b.service_name} in ${b.area} on ${b.date} at ${b.time}. Total is ${naira(r.booking.total)}, pay on delivery. Anything else?`, booking: r.booking, trace: this.trace };
    }
    if (this.pending && /^(no|cancel|stop)/.test(t)) { this.pending = null; return { reply: "No problem, I have cancelled that booking draft. Nothing was saved.", trace: this.trace }; }
    const refMatch = t.match(/ff-[a-z0-9]{6}/i);
    if (refMatch) { log("site_action website_get_booking "+refMatch[0].toUpperCase()); const r=await siteActions.website_get_booking({reference:refMatch[0]}); return { reply: r.ok ? `Booking ${r.booking.reference}: ${r.booking.quantity} x ${r.booking.service_name||r.booking.service_id} for ${r.booking.customer_name}, pickup ${r.booking.area} ${r.booking.date} ${r.booking.time}, total ${naira(r.booking.total)}, status ${r.booking.status}.` : r.reason, trace:this.trace }; }
    if (/who|where|hours|open|area|deliver/.test(t) && !/book|pickup/.test(t)) {
      log("site_action website_get_services");
      return { reply: `We are ${CATALOG.business.name} in ${CATALOG.business.city}, open ${CATALOG.business.hoursLabel}. We pick up in ${AREAS.join(", ")}. Delivery is ${naira(DELIVERY_FEE)}, free on orders of ${naira(FREE_DELIVERY_OVER)} or more.`, trace: this.trace };
    }
    if (/price|how much|cost|services|offer/.test(t) && !/book/.test(t)) {
      log("site_action website_get_services");
      const parsed = parseIntent(text);
      if (parsed.service) {
        const hasQuantity = /(\d+|one|two|three|four|five|six|seven|eight|nine|ten)\s+(bags?|pieces?|sets?|shirts?|suits?|duvets?)/.test(t);
        if (hasQuantity) {
          const quote = quoteBooking(parsed.service.id, parsed.quantity);
          return { reply: `${parsed.quantity} x ${parsed.service.name} is ${naira(quote.subtotal)} at ${naira(parsed.service.price)} ${parsed.service.unit}. With delivery, the total is ${naira(quote.total)}${quote.delivery_fee === 0 ? ", because delivery is free at that amount" : ""}. It is ready in ${parsed.service.turnaround}.`, trace: this.trace };
        }
        return { reply: `${parsed.service.name} is ${naira(parsed.service.price)} ${parsed.service.unit}, ready in ${parsed.service.turnaround}. Delivery is ${naira(DELIVERY_FEE)}, free on orders of ${naira(FREE_DELIVERY_OVER)} or more.`, trace: this.trace };
      }
      const lines = SERVICES.map((service) => `${service.name}, ${naira(service.price)} ${service.unit}, ready in ${service.turnaround}`).join(". ");
      return { reply: lines + ". Which one would you like to book?", trace: this.trace };
    }
    if (/free|available|slots?|times/.test(t) && !/book/.test(t)) {
      const { date } = parseIntent(text);
      log("site_action website_check_availability " + date);
      const av = checkAvailability(date);
      if (av.closed) return { reply: `We are closed on ${date}, it is a Sunday. Try Monday to Saturday.`, trace: this.trace };
      return { reply: `Free pickup times on ${date}: ${av.slots.filter((s) => s.available).map((s) => s.time).join(", ")}.`, trace: this.trace };
    }
    if (/book|pickup|collect|wash|dry clean|iron|express|duvet/.test(t) || this.draft) {
      const p = parseIntent(text);
      if (this.draft) { for (const k of ["service","area","time","name"]) if (!p[k] && this.draft[k]) p[k]=this.draft[k]; if (p.quantity===1 && this.draft.quantity) p.quantity=this.draft.quantity; if (!/tomorrow|monday|tuesday|wednesday|thursday|friday|saturday|sunday|\d{4}-/.test(t) && this.draft.date) p.date=this.draft.date; }
      if (!p.service && /bags?/.test(t)) p.service = SERVICES[0];
      const missing = [];
      if (!p.service) missing.push("which service");
      if (!p.area) missing.push("your area, we serve " + AREAS.join(", "));
      if (!p.time) missing.push("a pickup time, " + SLOTS.join(", "));
      if (!p.name) missing.push("your name");
      if (missing.length) { this.draft=p; return { reply: "I can book that. I still need " + missing.join(", ") + ".", trace: this.trace }; }
      this.draft=null;
      log("agent booking_specialist -> website_quote_booking");
      const q = quoteBooking(p.service.id, p.quantity);
      const v = validateBooking({ service_id: p.service.id, quantity: p.quantity, customer_name: p.name, area: p.area, date: p.date, time: p.time });
      if (!v.ok) return { reply: v.reason, trace: this.trace };
      this.pending = { service_id: p.service.id, service_name: p.service.name, quantity: p.quantity, customer_name: p.name, area: p.area, date: p.date, time: p.time };
      return { reply: `Let me read it back. ${p.quantity} x ${p.service.name} for ${p.name}, pickup in ${p.area} on ${p.date} at ${p.time}. Total ${naira(q.total)}${q.delivery_fee === 0 ? ", delivery free" : " including delivery"}. Should I book it? Say yes to confirm.`, trace: this.trace };
    }
    return { reply: "I can help with services and prices, pickup times, or booking a pickup. Try, book a pickup tomorrow at 10am in Wuse for two bags, my name is Adaeze.", trace: this.trace };
  }
}
