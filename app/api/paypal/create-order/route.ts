import { BUSINESS, SERVICES, TIME_SLOTS, US_STATES, isValidZip, priceCart, type Address, type CartLine } from "@/lib/catalog";
import { PayPalError, amount, clip, paypalRequest } from "@/lib/paypal";

type CartBody = { kind: "cart"; items: CartLine[]; address: Address };
type BookingBody = {
  kind: "booking";
  serviceId: string;
  date: string;
  time: string;
  ownerName: string;
  email: string;
  petName: string;
  petType: string;
  notes: string;
  address: Address;
};

const bad = (message: string) => Response.json({ error: message }, { status: 400 });

function checkAddress(a: Address | undefined): string | null {
  if (!a) return "Missing address.";
  if (!a.fullName?.trim() || !a.street?.trim() || !a.city?.trim()) return "Please complete the address.";
  if (!US_STATES[a.state]) return "Please choose a US state.";
  if (!isValidZip(a.zip ?? "")) return "Please enter a valid ZIP code.";
  return null;
}

const toPayPalShipping = (a: Address) => ({
  name: { full_name: clip(a.fullName.trim(), 300) },
  address: {
    address_line_1: clip(a.street.trim(), 300),
    ...(a.apt?.trim() ? { address_line_2: clip(a.apt.trim(), 300) } : {}),
    admin_area_2: clip(a.city.trim(), 120),
    admin_area_1: a.state,
    postal_code: a.zip,
    country_code: "US",
  },
});

export async function POST(request: Request) {
  let body: CartBody | BookingBody;
  try {
    body = await request.json();
  } catch {
    return bad("Invalid request.");
  }

  try {
    let order: Record<string, unknown>;

    if (body.kind === "cart") {
      const addrErr = checkAddress(body.address);
      if (addrErr) return bad(addrErr);
      if (!Array.isArray(body.items) || body.items.length === 0) return bad("Your cart is empty.");

      // Prices come from the catalog on the server — never from the browser.
      const priced = priceCart(body.items, body.address.state);

      order = {
        intent: "CAPTURE",
        purchase_units: [
          {
            reference_id: "shop",
            description: clip(`${BUSINESS.name} shop order`),
            amount: {
              ...amount(priced.total),
              breakdown: {
                item_total: amount(priced.subtotal),
                shipping: amount(priced.shipping),
                tax_total: amount(priced.tax),
              },
            },
            items: priced.items.map(({ product, qty }) => ({
              name: clip(product.name),
              sku: product.id,
              quantity: String(qty),
              unit_amount: amount(product.price),
              category: "PHYSICAL_GOODS",
            })),
            shipping: toPayPalShipping(body.address),
          },
        ],
        application_context: {
          brand_name: clip(BUSINESS.name),
          shipping_preference: "SET_PROVIDED_ADDRESS",
          user_action: "PAY_NOW",
        },
      };
    } else if (body.kind === "booking") {
      const service = SERVICES.find((s) => s.id === body.serviceId);
      if (!service) return bad("Unknown service.");
      if (!/^\d{4}-\d{2}-\d{2}$/.test(body.date ?? "")) return bad("Please choose a date.");
      const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
      if (body.date < yesterday) return bad("Please choose a future date.");
      if (!TIME_SLOTS.includes(body.time)) return bad("Please choose a time.");
      if (!body.ownerName?.trim() || !body.petName?.trim()) return bad("Please fill in your name and your pet's name.");
      if (!/^\S+@\S+\.\S+$/.test(body.email ?? "")) return bad("Please enter a valid email.");
      const addrErr = checkAddress(body.address);
      if (addrErr) return bad(addrErr);

      const pet = `${body.petName.trim()} (${body.petType || "Pet"})`;
      order = {
        intent: "CAPTURE",
        purchase_units: [
          {
            reference_id: "booking",
            description: clip(`${service.name} for ${pet} on ${body.date} at ${body.time}`),
            // Shows up in your PayPal transaction details so you know who booked.
            custom_id: clip(`BOOKING ${body.date} ${body.time} | ${body.email} | ${body.address.phone || "no phone"}`),
            amount: { ...amount(service.price), breakdown: { item_total: amount(service.price) } },
            items: [
              {
                name: clip(`${service.name} — ${pet}`),
                description: clip(`${body.date} ${body.time}. Notes: ${body.notes?.trim() || "none"}`),
                sku: service.id,
                quantity: "1",
                unit_amount: amount(service.price),
              },
            ],
            // The service address is passed as the "shipping" address so it appears in PayPal.
            shipping: toPayPalShipping({ ...body.address, fullName: body.ownerName }),
          },
        ],
        application_context: {
          brand_name: clip(BUSINESS.name),
          shipping_preference: "SET_PROVIDED_ADDRESS",
          user_action: "PAY_NOW",
        },
      };
    } else {
      return bad("Invalid request.");
    }

    const created = await paypalRequest<{ id: string }>("/v2/checkout/orders", order, crypto.randomUUID());
    return Response.json({ id: created.id });
  } catch (err) {
    if (err instanceof PayPalError) return Response.json({ error: err.message }, { status: 502 });
    const msg = err instanceof Error ? err.message : "Something went wrong.";
    console.error("create-order failed", msg);
    return Response.json({ error: msg.startsWith("Unknown product") || msg.startsWith("Invalid") ? msg : "Could not start payment. Please try again." }, { status: 500 });
  }
}
