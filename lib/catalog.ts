/* =====================================================================
   SHOP CATALOG — the single source of truth for what you sell.
   The website AND the payment server both read prices from here,
   so customers can't change a price in their browser.

   ⚠️  BEFORE GOING LIVE: replace every product, service and price
   below with what you really sell, and fill in BUSINESS.
   ===================================================================== */

export const BUSINESS = {
  name: "PawPal Care", // ← your business name
  email: "", // ← optional: where customers can reach you (leave "" to hide it on the site)
  phone: "", // ← optional, e.g. "(555) 123-4567"
  serviceArea: "your city and surrounding areas", // ← where you offer local services
  currency: "USD",
};

export const SHIPPING = {
  flatRate: 5.99, // shipping for orders under the free threshold
  freeOver: 50, // free shipping when the subtotal is at least this
  remoteSurcharge: 9.99, // extra for Alaska / Hawaii
  remoteStates: ["AK", "HI"],
  // States that get the fastest delivery (near where you ship from)
  nearStates: ["ME", "NH", "VT", "MA", "RI", "CT", "NY", "NJ", "PA", "DE", "MD", "DC", "VA", "WV", "NC", "SC", "GA", "FL", "OH"],
};

// Sales tax: set this to your rate (e.g. 0.07 for 7%) once you know what you must collect.
export const TAX_RATE = 0;

const img = (id: string, w = 800) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${w}&q=80`;

export type Service = {
  id: string;
  name: string;
  icon: string;
  price: number;
  duration: string;
  description: string;
  image: string;
};

export type Product = {
  id: string;
  name: string;
  category: "Food" | "Toys" | "Grooming" | "Accessories";
  icon: string;
  price: number;
  image: string;
};

export const SERVICES: Service[] = [
  { id: "groom", name: "Full Grooming", icon: "🛁", price: 55, duration: "90 min", image: img("photo-1516734212186-a967f81ad0d7"), description: "Bath, haircut, nail trim, ear cleaning and a fresh-scented finish." },
  { id: "walk", name: "Dog Walking", icon: "🦮", price: 20, duration: "30 min", image: img("photo-1548199973-03cce0bbc87b"), description: "A safe, energetic walk around your neighborhood, with a photo update afterwards." },
  { id: "sit", name: "Pet Sitting", icon: "🏠", price: 35, duration: "Per visit", image: img("photo-1514888286974-6c03e2ca1dba"), description: "In-home visits for feeding, playtime, litter care and companionship." },
  { id: "board", name: "Overnight Stay", icon: "🌙", price: 60, duration: "Per night", image: img("photo-1541781774459-bb2af2f05b55"), description: "An overnight stay with your pet so they're never alone at night." },
  { id: "train", name: "Basic Training", icon: "🎓", price: 45, duration: "60 min", image: img("photo-1587300003388-59208cc962cb"), description: "Positive-reinforcement sessions for sit, stay, recall and leash manners." },
];

export const PRODUCTS: Product[] = [
  { id: "p1", name: "Premium Dog Kibble 5lb", category: "Food", icon: "🍖", price: 24.99, image: img("photo-1568640347023-a616a30bc3bd") },
  { id: "p2", name: "Salmon Cat Food 3lb", category: "Food", icon: "🐟", price: 18.5, image: img("photo-1615497001839-b0a0eac3274c") },
  { id: "p3", name: "Squeaky Plush Bone", category: "Toys", icon: "🦴", price: 8.99, image: img("photo-1535294435445-d7249524ef2e") },
  { id: "p4", name: "Feather Wand Teaser", category: "Toys", icon: "🪶", price: 6.49, image: img("photo-1545249390-6bdfa286032f") },
  { id: "p5", name: "Durable Rope Tug", category: "Toys", icon: "🪢", price: 11.0, image: img("photo-1576201836106-db1758fd1c97") },
  { id: "p6", name: "Gentle Oatmeal Shampoo", category: "Grooming", icon: "🧴", price: 12.99, image: img("photo-1516734212186-a967f81ad0d7") },
  { id: "p7", name: "Slicker Brush", category: "Grooming", icon: "🪮", price: 14.25, image: img("photo-1596492784531-6e6eb5ea9993") },
  { id: "p8", name: "Adjustable Collar", category: "Accessories", icon: "📿", price: 15.0, image: img("photo-1605568427561-40dd23c2acea") },
  { id: "p9", name: "Cozy Pet Bed", category: "Accessories", icon: "🛏️", price: 39.99, image: img("photo-1591946614720-90a587da4a36") },
  { id: "p10", name: "Stainless Food Bowl", category: "Accessories", icon: "🥣", price: 9.75, image: img("photo-1601758124510-52d02ddb7cbd") },
];

export const TIME_SLOTS = ["9:00 AM", "10:30 AM", "12:00 PM", "1:30 PM", "3:00 PM", "4:30 PM"];

/* ---------------------------------------------------------------------
   Shared helpers (used by both the page and the payment server)
--------------------------------------------------------------------- */
export const US_STATES: Record<string, string> = {
  AL: "Alabama", AK: "Alaska", AZ: "Arizona", AR: "Arkansas", CA: "California", CO: "Colorado", CT: "Connecticut",
  DE: "Delaware", DC: "District of Columbia", FL: "Florida", GA: "Georgia", HI: "Hawaii", ID: "Idaho", IL: "Illinois",
  IN: "Indiana", IA: "Iowa", KS: "Kansas", KY: "Kentucky", LA: "Louisiana", ME: "Maine", MD: "Maryland",
  MA: "Massachusetts", MI: "Michigan", MN: "Minnesota", MS: "Mississippi", MO: "Missouri", MT: "Montana",
  NE: "Nebraska", NV: "Nevada", NH: "New Hampshire", NJ: "New Jersey", NM: "New Mexico", NY: "New York",
  NC: "North Carolina", ND: "North Dakota", OH: "Ohio", OK: "Oklahoma", OR: "Oregon", PA: "Pennsylvania",
  RI: "Rhode Island", SC: "South Carolina", SD: "South Dakota", TN: "Tennessee", TX: "Texas", UT: "Utah",
  VT: "Vermont", VA: "Virginia", WA: "Washington", WV: "West Virginia", WI: "Wisconsin", WY: "Wyoming",
};

export type Address = { fullName: string; phone: string; street: string; apt: string; city: string; state: string; zip: string };
export const EMPTY_ADDRESS: Address = { fullName: "", phone: "", street: "", apt: "", city: "", state: "", zip: "" };

export const money = (n: number) => `$${n.toFixed(2)}`;
const toCents = (n: number) => Math.round(n * 100);
const fromCents = (c: number) => c / 100;

export const deliveryEstimate = (state: string) => {
  if (!state) return "";
  if (SHIPPING.remoteStates.includes(state)) return "6–9 business days";
  if (SHIPPING.nearStates.includes(state)) return "1–3 business days";
  return "3–5 business days";
};

export type CartLine = { id: string; qty: number };

/** Computes the cart totals from the catalog. Throws if an item is unknown. */
export function priceCart(lines: CartLine[], state: string) {
  const items = lines.map((l) => {
    const product = PRODUCTS.find((p) => p.id === l.id);
    if (!product) throw new Error(`Unknown product: ${l.id}`);
    const qty = Math.floor(Number(l.qty));
    if (!Number.isFinite(qty) || qty < 1 || qty > 99) throw new Error("Invalid quantity");
    return { product, qty };
  });
  const subtotalC = items.reduce((s, i) => s + toCents(i.product.price) * i.qty, 0);
  const shippingC =
    subtotalC === 0
      ? 0
      : (subtotalC >= toCents(SHIPPING.freeOver) ? 0 : toCents(SHIPPING.flatRate)) +
        (SHIPPING.remoteStates.includes(state) ? toCents(SHIPPING.remoteSurcharge) : 0);
  const taxC = Math.round(subtotalC * TAX_RATE);
  return {
    items,
    subtotal: fromCents(subtotalC),
    shipping: fromCents(shippingC),
    tax: fromCents(taxC),
    total: fromCents(subtotalC + shippingC + taxC),
  };
}

export const isValidZip = (zip: string) => /^\d{5}(-\d{4})?$/.test(zip);
