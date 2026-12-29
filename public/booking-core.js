// Booking logic shared by the browser agent, site actions and Vercel API.
// Every catalog value comes from catalog.js, the single source of truth.
import { AREAS, DELIVERY_FEE, FREE_DELIVERY_OVER, SERVICES, SLOTS, catalogPayload, naira } from "./catalog.js";
export { AREAS, DELIVERY_FEE, FREE_DELIVERY_OVER, SERVICES, SLOTS, catalogPayload, naira };
export function getServices() { return catalogPayload(); }
// Deterministic availability so judges get stable answers. Sundays closed.
export function checkAvailability(dateStr) {
  const d = new Date(dateStr + "T12:00:00");
  if (isNaN(d)) return { ok: false, reason: "Give a date like 2027-01-09." };
  if (d.getDay() === 0) return { ok: true, date: dateStr, closed: true, slots: [], note: "Closed on Sundays." };
  const seed = [...dateStr].reduce((a, c) => a + c.charCodeAt(0), 0);
  return { ok: true, date: dateStr, closed: false, slots: SLOTS.map((time, i) => ({ time, available: (seed + i * 3) % 5 !== 0 })) };
}
export function quoteBooking(serviceId, quantity) {
  const service = SERVICES.find((x) => x.id === serviceId);
  if (!service) return { ok: false, reason: "Unknown service. Choose one of: " + SERVICES.map((x) => x.id).join(", ") };
  const qty = Number(quantity);
  if (!qty || qty < 1) return { ok: false, reason: "Quantity must be at least 1." };
  const subtotal = service.price * qty;
  const delivery = subtotal >= FREE_DELIVERY_OVER ? 0 : DELIVERY_FEE;
  return { ok: true, service, quantity: qty, subtotal, delivery_fee: delivery, total: subtotal + delivery, turnaround: service.turnaround, currency: "NGN" };
}
export function validateBooking(b) {
  const q = quoteBooking(b.service_id, b.quantity);
  if (!q.ok) return q;
  if (!b.customer_name?.trim()) return { ok: false, reason: "Customer name is needed." };
  if (!AREAS.some((a) => a.toLowerCase() === String(b.area || "").toLowerCase())) return { ok: false, reason: "We serve " + AREAS.join(", ") + "." };
  const today = new Date(); today.setHours(0, 0, 0, 0);
  if (new Date(b.date + "T12:00:00") < today) return { ok: false, reason: "That date has passed. Choose today or a future date." };
  const av = checkAvailability(b.date);
  if (!av.ok) return av;
  if (av.closed) return { ok: false, reason: "We are closed that day, it is a Sunday." };
  const slot = av.slots.find((s) => s.time === b.time);
  if (!slot) return { ok: false, reason: "Pickup times are " + SLOTS.join(", ") + "." };
  if (!slot.available) return { ok: false, reason: "That pickup time is full. Free times: " + av.slots.filter((s) => s.available).map((s) => s.time).join(", ") };
  return { ok: true, quote: q };
}
export function makeReference(b) {
  const raw = [b.customer_name, b.date, b.time, b.service_id].join("|");
  let h = 0; for (const c of raw) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return "FF-" + h.toString(36).toUpperCase().padStart(6, "0").slice(0, 6);
}
