// FreshFold's single source of truth.
// The customer price list, booking form, browser agent, site actions and
// Vercel API all import this catalog, so a price can only change in one place.
export const CATALOG = Object.freeze({
  business: Object.freeze({
    name: "FreshFold Laundry",
    city: "Abuja",
    currency: "NGN",
    hoursLabel: "Monday to Saturday, 7am to 9pm",
    closedDay: "Sunday",
  }),
  services: Object.freeze([
    Object.freeze({ id: "wash-fold", name: "Wash and Fold", price: 3500, unit: "per bag", turnaround: "24 hours", description: "Everyday clothes washed, dried and neatly folded." }),
    Object.freeze({ id: "wash-iron", name: "Wash and Iron", price: 500, unit: "per piece", turnaround: "48 hours", description: "Shirts, trousers and dresses washed and pressed ready to wear." }),
    Object.freeze({ id: "dry-clean", name: "Dry Cleaning", price: 2500, unit: "per piece", turnaround: "72 hours", description: "Suits, agbada and delicate fabrics handled with care." }),
    Object.freeze({ id: "express", name: "Express Same Day", price: 6000, unit: "per bag", turnaround: "6 hours", description: "Drop before 10am, collect same evening." }),
    Object.freeze({ id: "bedding", name: "Bedding and Duvets", price: 4500, unit: "per set", turnaround: "48 hours", description: "Duvets, bed sheets and curtains deep cleaned." }),
  ]),
  areas: Object.freeze(["Wuse", "Maitama", "Gwarinpa", "Utako", "Asokoro", "Jabi"]),
  pickupSlots: Object.freeze(["08:00", "10:00", "12:00", "14:00", "16:00", "18:00"]),
  deliveryFee: 1000,
  freeDeliveryOver: 10000,
});

export const SERVICES = CATALOG.services;
export const AREAS = CATALOG.areas;
export const SLOTS = CATALOG.pickupSlots;
export const DELIVERY_FEE = CATALOG.deliveryFee;
export const FREE_DELIVERY_OVER = CATALOG.freeDeliveryOver;
export const naira = (amount) => "₦" + Number(amount).toLocaleString("en-NG");

export function catalogPayload() {
  return {
    ok: true,
    business: `${CATALOG.business.name}, ${CATALOG.business.city}`,
    currency: CATALOG.business.currency,
    hours: CATALOG.business.hoursLabel,
    services: SERVICES,
    areas: AREAS,
    pickup_slots: SLOTS,
    delivery_fee: DELIVERY_FEE,
    free_delivery_over: FREE_DELIVERY_OVER,
  };
}
