// Shared site-action definitions for the browser runtime and peer runtimes.
// Names here are unprefixed in the manifest; model tools are website_<name>.
import { AREAS, SERVICES, SLOTS } from "./catalog.js";

const serviceField = { type: "string", enum: SERVICES.map((s) => s.id), description: "Service id from website_get_services." };
const quantityField = { type: "number", minimum: 1, description: "Number of bags, pieces or sets, according to the service unit." };
const dateField = { type: "string", format: "date", description: "Pickup date in YYYY-MM-DD format." };

export const ACTION_DEFINITIONS = [
  {
    name: "get_services",
    description: "List FreshFold Laundry services with prices in Nigerian naira, units, turnaround, pickup areas, slots and delivery rules. Read only.",
    effect: "read",
    inputSchema: { type: "object", properties: {}, required: [], additionalProperties: false },
  },
  {
    name: "check_availability",
    description: "Check FreshFold Laundry pickup slots for a date. Read only.",
    effect: "read",
    inputSchema: { type: "object", properties: { date: dateField }, required: ["date"], additionalProperties: false },
  },
  {
    name: "quote_booking",
    description: "Quote a FreshFold Laundry booking total from the synchronized catalog, including delivery. Read only.",
    effect: "read",
    inputSchema: { type: "object", properties: { service_id: serviceField, quantity: quantityField }, required: ["service_id", "quantity"], additionalProperties: false },
  },
  {
    name: "create_booking",
    description: "Create a FreshFold Laundry pickup booking. The browser asks the visitor to confirm the destination and arguments before this irreversible action runs.",
    effect: "irreversible",
    inputSchema: {
      type: "object",
      properties: {
        service_id: serviceField,
        quantity: quantityField,
        customer_name: { type: "string", minLength: 1, description: "Customer name the visitor gave." },
        area: { type: "string", enum: [...AREAS], description: "Pickup area in Abuja." },
        date: dateField,
        time: { type: "string", enum: [...SLOTS], description: "Pickup time." },
      },
      required: ["service_id", "quantity", "customer_name", "area", "date", "time"],
      additionalProperties: false,
    },
  },
  {
    name: "get_booking",
    description: "Look up a FreshFold Laundry booking made in this browser by reference. Read only.",
    effect: "read",
    inputSchema: { type: "object", properties: { reference: { type: "string", description: "Booking reference such as FF-ABC123." } }, required: ["reference"], additionalProperties: false },
  },
];
