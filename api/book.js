import { bookings, cors, makeReference, quoteBooking, validateBooking } from "./_core.js";
export default async (req, res) => {
  cors(res);
  if (req.method === "OPTIONS") return res.status(204).end();
  if (req.method === "GET") {
    const booking = bookings.get(String(req.query.reference || "").toUpperCase());
    return booking ? res.json({ ok: true, booking }) : res.status(404).json({ ok: false, reason: "booking not found" });
  }
  if (req.method !== "POST") return res.status(405).json({ ok: false, reason: "POST to book, GET ?reference= to look up" });
  let body;
  try { body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : (req.body || {}); }
  catch { return res.status(400).json({ ok: false, reason: "Request body must be valid JSON." }); }
  if (body.action === "quote") {
    const quote = quoteBooking(body.service_id, body.quantity);
    return res.status(quote.ok ? 200 : 400).json(quote);
  }
  const validation = validateBooking(body);
  if (!validation.ok) return res.status(400).json(validation);
  const reference = makeReference(body);
  const booking = { ...body, service_name: validation.quote.service.name, reference, subtotal: validation.quote.subtotal, delivery_fee: validation.quote.delivery_fee, total: validation.quote.total, currency: "NGN", status: "confirmed", created_via: "api" };
  bookings.set(reference, booking);
  return res.status(201).json({ ok: true, booking });
};
