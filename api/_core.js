// API adapter only. Catalog and booking rules are imported from the same
// public modules used by the website and browser agent.
import { AREAS, DELIVERY_FEE, FREE_DELIVERY_OVER, SERVICES, SLOTS, catalogPayload } from "../public/catalog.js";
import { checkAvailability, getServices, makeReference, quoteBooking, validateBooking } from "../public/booking-core.js";
function cors(res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET,POST,OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
}
globalThis.__ffBookings = globalThis.__ffBookings || new Map();
export const bookings = globalThis.__ffBookings;
export { AREAS, DELIVERY_FEE, FREE_DELIVERY_OVER, SERVICES, SLOTS, catalogPayload, checkAvailability, cors, getServices, makeReference, quoteBooking, validateBooking };
