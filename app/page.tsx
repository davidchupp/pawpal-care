"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import PayPalCheckout, { type PaymentResult } from "@/components/PayPalCheckout";
import {
  BUSINESS,
  EMPTY_ADDRESS,
  PRODUCTS,
  SERVICES,
  SHIPPING,
  TIME_SLOTS,
  US_STATES,
  deliveryEstimate,
  isValidZip,
  money,
  priceCart,
  type Address,
  type Product,
} from "@/lib/catalog";

/* ----------------------------------------------------------------
   Types
----------------------------------------------------------------- */
type BookingForm = {
  serviceId: string;
  ownerName: string;
  email: string;
  petName: string;
  petType: string;
  date: string;
  time: string;
  notes: string;
};

type PaidBooking = BookingForm & { id: string; transactionId: string };

type Guide = {
  id: string;
  title: string;
  category: "Dogs" | "Cats" | "Small Pets" | "General";
  icon: string;
  summary: string;
  tips: string[];
  image: string;
};

type CartItem = { product: Product; qty: number };
type Tab = "home" | "services" | "guides" | "shop";

/* ----------------------------------------------------------------
   Images — falls back to the emoji if a photo fails to load
----------------------------------------------------------------- */
const img = (id: string, w = 800) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${w}&q=80`;

function Photo({ src, alt, fallback, className = "" }: { src: string; alt: string; fallback: string; className?: string }) {
  const [failed, setFailed] = useState(false);
  if (failed) {
    return (
      <div className={`flex items-center justify-center bg-gradient-to-br from-emerald-100 to-amber-100 text-6xl ${className}`}>
        {fallback}
      </div>
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt={alt} loading="lazy" onError={() => setFailed(true)} className={`object-cover ${className}`} />
  );
}

/* ----------------------------------------------------------------
   Care guides (free content)
----------------------------------------------------------------- */
const GUIDES: Guide[] = [
  {
    id: "g1", image: img("photo-1583511655857-d19b40a7a54e"), title: "Puppy's First Week Home", category: "Dogs", icon: "🐶",
    summary: "Set your new puppy up for success with routines, safe spaces and gentle training.",
    tips: ["Create a quiet crate or bed area", "Take them outside every 2–3 hours", "Start name recognition with treats", "Book a first vet visit within 7 days"],
  },
  {
    id: "g2", image: img("photo-1574158622682-e40e69881006"), title: "Keeping Indoor Cats Happy", category: "Cats", icon: "🐱",
    summary: "Indoor cats need stimulation. Here's how to keep them active and content.",
    tips: ["Rotate toys weekly to keep them interesting", "Add vertical space like cat trees or shelves", "Schedule two short play sessions daily", "Keep the litter box clean and in a quiet spot"],
  },
  {
    id: "g3", image: img("photo-1589924691995-400dc9ecc119"), title: "Healthy Diet Basics", category: "General", icon: "🥕",
    summary: "Choosing the right food and portions for your pet's age, size and activity.",
    tips: ["Follow portion guides on the food label", "Always provide fresh water", "Avoid chocolate, grapes, onions and xylitol", "Ask your vet before switching diets"],
  },
  {
    id: "g4", image: img("photo-1585110396000-c9ffd4e4b308"), title: "Rabbit & Guinea Pig Care", category: "Small Pets", icon: "🐰",
    summary: "Small pets have big needs — from hay to habitat size.",
    tips: ["Unlimited fresh hay daily", "Give a spacious, chew-safe enclosure", "Guinea pigs need vitamin C in their diet", "Handle gently and support their back"],
  },
  {
    id: "g5", image: img("photo-1625316708582-7c38734be31d"), title: "Grooming at Home", category: "Dogs", icon: "✂️",
    summary: "Brushing, bathing and nail care between professional grooming visits.",
    tips: ["Brush 2–3 times a week to reduce shedding", "Use pet-specific shampoo only", "Trim nails a little at a time", "Reward calm behavior with treats"],
  },
  {
    id: "g6", image: img("photo-1507146426996-ef05306b995a"), title: "Senior Pet Comfort", category: "General", icon: "💛",
    summary: "Help older pets stay comfortable, mobile and happy in their golden years.",
    tips: ["Use orthopedic bedding", "Schedule vet checkups twice a year", "Keep walks shorter but regular", "Add ramps or non-slip rugs at home"],
  },
];

const GUIDE_CATEGORIES = ["All", "Dogs", "Cats", "Small Pets", "General"] as const;
const PRODUCT_CATEGORIES = ["All", "Food", "Toys", "Grooming", "Accessories"] as const;

const EMPTY_BOOKING: BookingForm = {
  serviceId: "",
  ownerName: "",
  email: "",
  petName: "",
  petType: "Dog",
  date: "",
  time: "",
  notes: "",
};

const stateCodeFromName = (name: string) =>
  Object.keys(US_STATES).find((code) => US_STATES[code].toLowerCase() === name.trim().toLowerCase()) ?? "";

function addressError(a: Address, needName = true): string {
  if ((needName && !a.fullName.trim()) || !a.street.trim() || !a.city.trim() || !a.state || !a.zip.trim())
    return "Please fill in all required address fields.";
  if (!isValidZip(a.zip.trim())) return "Please enter a valid 5-digit ZIP code.";
  if (a.phone && a.phone.replace(/\D/g, "").length < 10) return "Please enter a valid phone number, or leave it blank.";
  return "";
}

/** Fills an address from the browser's location using OpenStreetMap (free, no API key). */
function locateAddress(onDone: (patch: Partial<Address> | null, message: string) => void) {
  if (!("geolocation" in navigator)) return onDone(null, "Location isn't supported in this browser. Please type your address.");
  navigator.geolocation.getCurrentPosition(
    async ({ coords }) => {
      try {
        const res = await fetch(
          `https://nominatim.openstreetmap.org/reverse?format=jsonv2&addressdetails=1&lat=${coords.latitude}&lon=${coords.longitude}`,
          { headers: { Accept: "application/json" } }
        );
        if (!res.ok) throw new Error();
        const a = (await res.json()).address ?? {};
        if (a.country_code && a.country_code !== "us") return onDone(null, "We currently serve US addresses only.");
        onDone(
          {
            street: [a.house_number, a.road].filter(Boolean).join(" ") || undefined,
            city: a.city || a.town || a.village || a.hamlet || undefined,
            state: stateCodeFromName(a.state ?? "") || undefined,
            zip: (a.postcode ?? "").split("-")[0] || undefined,
          },
          "📍 Address filled from your location — please double-check it."
        );
      } catch {
        onDone(null, "Couldn't look up your address. Please type it in.");
      }
    },
    (err) =>
      onDone(
        null,
        err.code === err.PERMISSION_DENIED
          ? "Location permission was denied. You can type your address instead."
          : "Couldn't get your location. Please type your address."
      ),
    { enableHighAccuracy: true, timeout: 10000 }
  );
}

const inputCls =
  "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-900 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200";

/* Address fields, shared by booking and shipping */
function AddressFields({
  value,
  onChange,
  showName = true,
  locateLabel,
}: {
  value: Address;
  onChange: (a: Address) => void;
  showName?: boolean;
  locateLabel: string;
}) {
  const [locating, setLocating] = useState(false);
  const [msg, setMsg] = useState("");
  const set = (field: keyof Address, v: string) => onChange({ ...value, [field]: v });

  return (
    <div className="space-y-3">
      <button
        type="button"
        disabled={locating}
        onClick={() => {
          setLocating(true);
          setMsg("");
          locateAddress((patch, message) => {
            setLocating(false);
            setMsg(message);
            if (patch) {
              const clean = Object.fromEntries(Object.entries(patch).filter(([, v]) => v)) as Partial<Address>;
              onChange({ ...value, ...clean });
            }
          });
        }}
        className="flex w-full items-center justify-center gap-2 rounded-xl border-2 border-dashed border-emerald-400 bg-emerald-50 py-3 font-semibold text-emerald-700 transition hover:bg-emerald-100 disabled:opacity-60"
      >
        {locating ? "Finding your location…" : `📍 ${locateLabel}`}
      </button>
      {msg && <p className="text-xs text-slate-600">{msg}</p>}

      {showName && (
        <div>
          <label className="mb-1 block text-sm font-medium">Full name *</label>
          <input className={inputCls} autoComplete="name" value={value.fullName} onChange={(e) => set("fullName", e.target.value)} />
        </div>
      )}
      <div>
        <label className="mb-1 block text-sm font-medium">Street address *</label>
        <input className={inputCls} autoComplete="address-line1" placeholder="123 Main St" value={value.street} onChange={(e) => set("street", e.target.value)} />
      </div>
      <div>
        <label className="mb-1 block text-sm font-medium">Apt, suite, etc.</label>
        <input className={inputCls} autoComplete="address-line2" value={value.apt} onChange={(e) => set("apt", e.target.value)} />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="col-span-2 sm:col-span-1">
          <label className="mb-1 block text-sm font-medium">City *</label>
          <input className={inputCls} autoComplete="address-level2" value={value.city} onChange={(e) => set("city", e.target.value)} />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium">State *</label>
          <select className={inputCls} autoComplete="address-level1" value={value.state} onChange={(e) => set("state", e.target.value)}>
            <option value="">Select</option>
            {Object.entries(US_STATES).map(([code, name]) => (
              <option key={code} value={code}>
                {name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium">ZIP *</label>
          <input className={inputCls} autoComplete="postal-code" inputMode="numeric" maxLength={10} value={value.zip} onChange={(e) => set("zip", e.target.value)} />
        </div>
      </div>
      <div>
        <label className="mb-1 block text-sm font-medium">Phone (for updates)</label>
        <input type="tel" className={inputCls} autoComplete="tel" value={value.phone} onChange={(e) => set("phone", e.target.value)} />
      </div>
    </div>
  );
}

/* ----------------------------------------------------------------
   Page
----------------------------------------------------------------- */
export default function Home() {
  const [tab, setTab] = useState<Tab>("home");

  // Booking
  const [form, setForm] = useState<BookingForm>(EMPTY_BOOKING);
  const [serviceAddress, setServiceAddress] = useState<Address>(EMPTY_ADDRESS);
  const [bookingStep, setBookingStep] = useState<"details" | "pay">("details");
  const [bookings, setBookings] = useState<PaidBooking[]>([]);
  const [formError, setFormError] = useState("");
  const [bookingSuccess, setBookingSuccess] = useState("");

  // Guides
  const [guideQuery, setGuideQuery] = useState("");
  const [guideCat, setGuideCat] = useState<(typeof GUIDE_CATEGORIES)[number]>("All");
  const [openGuide, setOpenGuide] = useState<string | null>(null);

  // Shop
  const [productCat, setProductCat] = useState<(typeof PRODUCT_CATEGORIES)[number]>("All");
  const [sort, setSort] = useState<"featured" | "low" | "high">("featured");
  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [checkoutStep, setCheckoutStep] = useState<"cart" | "shipping" | "checkout">("cart");
  const [address, setAddress] = useState<Address>(EMPTY_ADDRESS);
  const [shipError, setShipError] = useState("");
  const [lastOrder, setLastOrder] = useState<{ address: Address; eta: string; total: number; transactionId: string } | null>(null);

  // Dates are computed on the client after mount (not during prerender)
  const [today, setToday] = useState("");
  const [year, setYear] = useState<number | null>(null);
  useEffect(() => {
    const d = new Date();
    setToday(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`);
    setYear(d.getFullYear());
  }, []);

  /* ---------- derived ---------- */
  const filteredGuides = useMemo(() => {
    const q = guideQuery.trim().toLowerCase();
    return GUIDES.filter(
      (g) =>
        (guideCat === "All" || g.category === guideCat) &&
        (q === "" || g.title.toLowerCase().includes(q) || g.summary.toLowerCase().includes(q))
    );
  }, [guideQuery, guideCat]);

  const filteredProducts = useMemo(() => {
    const list = PRODUCTS.filter((p) => productCat === "All" || p.category === productCat);
    if (sort === "low") return [...list].sort((a, b) => a.price - b.price);
    if (sort === "high") return [...list].sort((a, b) => b.price - a.price);
    return list;
  }, [productCat, sort]);

  const cartCount = cart.reduce((sum, i) => sum + i.qty, 0);
  const totals = priceCart(
    cart.map((i) => ({ id: i.product.id, qty: i.qty })),
    address.state
  );
  const selectedService = SERVICES.find((s) => s.id === form.serviceId);

  /* ---------- booking ---------- */
  const updateForm = (field: keyof BookingForm, value: string) => {
    setForm((f) => ({ ...f, [field]: value }));
    setFormError("");
  };

  const startBooking = (serviceId: string) => {
    updateForm("serviceId", serviceId);
    setBookingStep("details");
    setBookingSuccess("");
    document.getElementById("booking-form")?.scrollIntoView({ behavior: "smooth" });
  };

  const continueToPayment = (e: React.FormEvent) => {
    e.preventDefault();
    const { serviceId, ownerName, email, petName, date, time } = form;
    if (!serviceId || !ownerName || !email || !petName || !date || !time) {
      setFormError("Please fill in all required fields.");
      return;
    }
    if (!/^\S+@\S+\.\S+$/.test(email)) {
      setFormError("Please enter a valid email address.");
      return;
    }
    const addrErr = addressError(serviceAddress, false);
    if (addrErr) {
      setFormError(addrErr);
      return;
    }
    setFormError("");
    setBookingStep("pay");
  };

  const onBookingPaid = (r: PaymentResult) => {
    setBookings((b) => [...b, { ...form, id: r.orderID, transactionId: r.captureId ?? r.orderID }]);
    setBookingSuccess(
      `🎉 Payment received! ${form.petName}'s ${selectedService?.name} is requested for ${form.date} at ${form.time}. We'll email ${form.email} to confirm within 24 hours.`
    );
    setForm(EMPTY_BOOKING);
    setServiceAddress(EMPTY_ADDRESS);
    setBookingStep("details");
  };

  /* ---------- cart ---------- */
  const addToCart = (product: Product) => {
    setLastOrder(null);
    setCart((c) => {
      const existing = c.find((i) => i.product.id === product.id);
      if (existing) return c.map((i) => (i.product.id === product.id ? { ...i, qty: Math.min(99, i.qty + 1) } : i));
      return [...c, { product, qty: 1 }];
    });
  };

  const changeQty = (id: string, delta: number) =>
    setCart((c) =>
      c.map((i) => (i.product.id === id ? { ...i, qty: Math.min(99, i.qty + delta) } : i)).filter((i) => i.qty > 0)
    );

  const removeFromCart = (id: string) => setCart((c) => c.filter((i) => i.product.id !== id));

  const continueToCheckout = () => {
    const err = addressError(address);
    if (err) {
      setShipError(err);
      return;
    }
    setShipError("");
    setCheckoutStep("checkout");
  };

  const onOrderPaid = (r: PaymentResult) => {
    setLastOrder({
      address,
      eta: deliveryEstimate(address.state),
      total: r.amount ? Number(r.amount) : totals.total,
      transactionId: r.captureId ?? r.orderID,
    });
    setCart([]);
    setCheckoutStep("cart");
    setCartOpen(false);
    setTab("shop");
  };

  useEffect(() => {
    if (cart.length === 0) setCheckoutStep("cart");
  }, [cart.length]);

  /* ---------- UI helpers ---------- */
  const NavButton = ({ id, label }: { id: Tab; label: string }) => (
    <button
      onClick={() => setTab(id)}
      className={`rounded-full px-4 py-2 text-sm font-medium transition ${
        tab === id ? "bg-emerald-600 text-white" : "text-slate-700 hover:bg-emerald-50"
      }`}
    >
      {label}
    </button>
  );

  const Pill = ({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) => (
    <button
      onClick={onClick}
      className={`rounded-full border px-4 py-1.5 text-sm transition ${
        active ? "border-emerald-600 bg-emerald-600 text-white" : "border-slate-300 bg-white text-slate-700 hover:border-emerald-400"
      }`}
    >
      {children}
    </button>
  );

  /* ----------------------------------------------------------------
     Render
  ----------------------------------------------------------------- */
  return (
    <div className="min-h-screen w-full bg-amber-50/40 text-slate-800">
      {/* Demo notice — set NEXT_PUBLIC_LIVE_STORE=true when you start taking real orders */}
      {process.env.NEXT_PUBLIC_LIVE_STORE !== "true" && (
        <div className="bg-amber-100 px-4 py-2 text-center text-sm text-amber-900">
          🧪 Portfolio demo — this store isn&apos;t taking real orders yet.
        </div>
      )}

      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
          <button onClick={() => setTab("home")} className="flex items-center gap-2 text-xl font-bold text-emerald-700">
            🐾 <span>{BUSINESS.name}</span>
          </button>
          <nav className="hidden gap-1 md:flex">
            <NavButton id="home" label="Home" />
            <NavButton id="services" label="Services & Booking" />
            <NavButton id="guides" label="Care Guides" />
            <NavButton id="shop" label="Shop" />
          </nav>
          <button
            onClick={() => setCartOpen(true)}
            className="relative rounded-full bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700"
            aria-label="Open cart"
          >
            🛒 Cart
            {cartCount > 0 && (
              <span className="absolute -right-2 -top-2 flex h-6 w-6 items-center justify-center rounded-full bg-orange-500 text-xs font-bold">
                {cartCount}
              </span>
            )}
          </button>
        </div>
        <nav className="flex gap-1 overflow-x-auto px-4 pb-3 md:hidden">
          <NavButton id="home" label="Home" />
          <NavButton id="services" label="Services" />
          <NavButton id="guides" label="Guides" />
          <NavButton id="shop" label="Shop" />
        </nav>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-10">
        {/* ================= HOME ================= */}
        {tab === "home" && (
          <section className="space-y-16">
            <div className="grid items-center gap-10 md:grid-cols-2">
              <div>
                <p className="mb-3 inline-block rounded-full bg-emerald-100 px-3 py-1 text-sm font-medium text-emerald-700">
                  Serving {BUSINESS.serviceArea}
                </p>
                <h1 className="mb-4 text-4xl font-extrabold leading-tight text-slate-900 md:text-5xl">
                  Loving care for your <span className="text-emerald-600">best friend</span>.
                </h1>
                <p className="mb-6 text-lg text-slate-600">
                  Grooming, walking, sitting and training — plus helpful care guides and pet supplies delivered to your door.
                </p>
                <div className="flex flex-wrap gap-3">
                  <button onClick={() => setTab("services")} className="rounded-full bg-emerald-600 px-6 py-3 font-semibold text-white hover:bg-emerald-700">
                    Book a Service
                  </button>
                  <button onClick={() => setTab("shop")} className="rounded-full border border-slate-300 bg-white px-6 py-3 font-semibold hover:border-emerald-500">
                    Visit the Shop
                  </button>
                </div>
              </div>
              <Photo
                src={img("photo-1548199973-03cce0bbc87b", 1200)}
                alt="Two happy dogs running through grass"
                fallback="🐕🐈"
                className="aspect-square w-full rounded-3xl shadow-xl"
              />
            </div>

            <div className="grid gap-6 md:grid-cols-3">
              {[
                { icon: "📅", title: "Easy Booking", text: "Pick a service, date and time, and pay securely online.", go: "services" as Tab },
                { icon: "📚", title: "Care Guides", text: "Practical tips for dogs, cats and small pets.", go: "guides" as Tab },
                { icon: "🛍️", title: "Pet Shop", text: `Food, toys and accessories. Free shipping over ${money(SHIPPING.freeOver)}.`, go: "shop" as Tab },
              ].map((f) => (
                <button
                  key={f.title}
                  onClick={() => setTab(f.go)}
                  className="rounded-2xl border border-slate-200 bg-white p-6 text-left shadow-sm transition hover:-translate-y-1 hover:shadow-md"
                >
                  <div className="mb-3 text-4xl">{f.icon}</div>
                  <h3 className="mb-1 text-lg font-bold">{f.title}</h3>
                  <p className="text-slate-600">{f.text}</p>
                </button>
              ))}
            </div>

            <div className="rounded-3xl bg-emerald-700 p-8 text-white md:p-12">
              <h2 className="mb-6 text-2xl font-bold">How booking works</h2>
              <div className="grid gap-6 md:grid-cols-3">
                {[
                  { n: "1", t: "Choose a service", d: "Pick what your pet needs, plus a date and time that suits you." },
                  { n: "2", t: "Pay securely", d: "Checkout with PayPal or any debit/credit card." },
                  { n: "3", t: "We confirm", d: "We'll email you within 24 hours to confirm. Full refund if we can't make it." },
                ].map((s) => (
                  <div key={s.n} className="rounded-2xl bg-white/10 p-5">
                    <span className="mb-3 flex h-9 w-9 items-center justify-center rounded-full bg-white font-bold text-emerald-700">{s.n}</span>
                    <p className="mb-1 font-semibold">{s.t}</p>
                    <p className="text-sm text-emerald-50">{s.d}</p>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* ================= SERVICES & BOOKING ================= */}
        {tab === "services" && (
          <section className="space-y-12">
            <div>
              <h2 className="mb-2 text-3xl font-bold text-slate-900">Services</h2>
              <p className="text-slate-600">Available in {BUSINESS.serviceArea}. Choose a service and book a time that works for you.</p>
            </div>

            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {SERVICES.map((s) => (
                <div key={s.id} className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:shadow-lg">
                  <div className="relative h-48 overflow-hidden">
                    <Photo src={s.image} alt={s.name} fallback={s.icon} className="h-full w-full transition duration-500 group-hover:scale-105" />
                    <span className="absolute left-3 top-3 rounded-full bg-white/90 px-3 py-1 text-lg shadow">{s.icon}</span>
                  </div>
                  <div className="flex flex-1 flex-col p-6">
                    <h3 className="text-lg font-bold">{s.name}</h3>
                    <p className="mb-4 flex-1 text-sm text-slate-600">{s.description}</p>
                    <div className="mb-4 flex items-center justify-between text-sm">
                      <span className="text-xl font-bold text-emerald-700">{money(s.price)}</span>
                      <span className="rounded-full bg-slate-100 px-3 py-1 text-slate-600">{s.duration}</span>
                    </div>
                    <button onClick={() => startBooking(s.id)} className="rounded-full bg-emerald-600 py-2 font-semibold text-white hover:bg-emerald-700">
                      Book now
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="grid gap-8 lg:grid-cols-5">
              {/* Booking form */}
              <div id="booking-form" className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-3">
                {bookingStep === "details" ? (
                  <form onSubmit={continueToPayment} className="space-y-4">
                    <h3 className="text-xl font-bold">Book an appointment</h3>
                    {bookingSuccess && <p className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800">{bookingSuccess}</p>}

                    <div>
                      <label className="mb-1 block text-sm font-medium">Service *</label>
                      <select className={inputCls} value={form.serviceId} onChange={(e) => updateForm("serviceId", e.target.value)}>
                        <option value="">Select a service</option>
                        {SERVICES.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.icon} {s.name} — {money(s.price)}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                      <div>
                        <label className="mb-1 block text-sm font-medium">Your name *</label>
                        <input className={inputCls} autoComplete="name" value={form.ownerName} onChange={(e) => updateForm("ownerName", e.target.value)} />
                      </div>
                      <div>
                        <label className="mb-1 block text-sm font-medium">Email *</label>
                        <input type="email" autoComplete="email" className={inputCls} value={form.email} onChange={(e) => updateForm("email", e.target.value)} />
                      </div>
                      <div>
                        <label className="mb-1 block text-sm font-medium">Pet&apos;s name *</label>
                        <input className={inputCls} value={form.petName} onChange={(e) => updateForm("petName", e.target.value)} />
                      </div>
                      <div>
                        <label className="mb-1 block text-sm font-medium">Pet type</label>
                        <select className={inputCls} value={form.petType} onChange={(e) => updateForm("petType", e.target.value)}>
                          {["Dog", "Cat", "Rabbit", "Bird", "Other"].map((t) => (
                            <option key={t}>{t}</option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="mb-1 block text-sm font-medium">Date *</label>
                        <input type="date" min={today || undefined} className={inputCls} value={form.date} onChange={(e) => updateForm("date", e.target.value)} />
                      </div>
                    </div>

                    <div>
                      <label className="mb-2 block text-sm font-medium">Time *</label>
                      <div className="grid grid-cols-3 gap-2">
                        {TIME_SLOTS.map((t) => (
                          <button
                            type="button"
                            key={t}
                            onClick={() => updateForm("time", t)}
                            className={`rounded-lg border py-2 text-sm transition ${
                              form.time === t ? "border-emerald-600 bg-emerald-600 text-white" : "border-slate-300 hover:border-emerald-500"
                            }`}
                          >
                            {t}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <p className="mb-2 text-sm font-medium">Where should we come? *</p>
                      <AddressFields
                        value={serviceAddress}
                        onChange={(a) => {
                          setServiceAddress(a);
                          setFormError("");
                        }}
                        showName={false}
                        locateLabel="Use my current location"
                      />
                    </div>

                    <div>
                      <label className="mb-1 block text-sm font-medium">Notes</label>
                      <textarea
                        rows={3}
                        className={inputCls}
                        placeholder="Allergies, temperament, gate codes, special requests…"
                        value={form.notes}
                        onChange={(e) => updateForm("notes", e.target.value)}
                      />
                    </div>

                    {formError && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{formError}</p>}

                    <button type="submit" className="w-full rounded-full bg-emerald-600 py-3 font-semibold text-white hover:bg-emerald-700">
                      Continue to payment{selectedService ? ` · ${money(selectedService.price)}` : ""} →
                    </button>
                  </form>
                ) : (
                  <div className="space-y-5">
                    <h3 className="text-xl font-bold">Confirm & pay</h3>
                    <div className="rounded-xl border border-slate-200 p-4 text-sm">
                      <div className="mb-2 flex items-center justify-between">
                        <p className="font-semibold">
                          {selectedService?.icon} {selectedService?.name}
                        </p>
                        <p className="text-lg font-bold text-emerald-700">{selectedService && money(selectedService.price)}</p>
                      </div>
                      <p className="text-slate-600">
                        {form.petName} ({form.petType}) · {form.date} · {form.time}
                      </p>
                      <p className="text-slate-600">
                        {serviceAddress.street}
                        {serviceAddress.apt ? `, ${serviceAddress.apt}` : ""}, {serviceAddress.city}, {serviceAddress.state} {serviceAddress.zip}
                      </p>
                      <p className="mt-2 text-xs text-slate-500">
                        We&apos;ll email {form.email} within 24 hours to confirm. If we can&apos;t make that time, you&apos;ll get a full refund.
                      </p>
                    </div>
                    <PayPalCheckout
                      getOrderBody={() => ({ kind: "booking", ...form, address: { ...serviceAddress, fullName: form.ownerName } })}
                      onPaid={onBookingPaid}
                    />
                    <button onClick={() => setBookingStep("details")} className="text-sm font-semibold text-emerald-700 hover:underline">
                      ← Edit booking details
                    </button>
                  </div>
                )}
              </div>

              {/* This visit's bookings */}
              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-2">
                <h3 className="mb-4 text-xl font-bold">Your bookings</h3>
                {bookings.length === 0 ? (
                  <p className="text-slate-500">Bookings you pay for will appear here.</p>
                ) : (
                  <ul className="space-y-3">
                    {bookings.map((b) => {
                      const svc = SERVICES.find((s) => s.id === b.serviceId);
                      return (
                        <li key={b.id} className="rounded-xl border border-slate-200 p-4">
                          <p className="font-semibold">
                            {svc?.icon} {svc?.name}
                          </p>
                          <p className="text-sm text-slate-600">
                            {b.petName} ({b.petType}) · {b.date} · {b.time}
                          </p>
                          <p className="mt-1 text-xs text-slate-500">Payment ID: {b.transactionId}</p>
                        </li>
                      );
                    })}
                  </ul>
                )}
                {BUSINESS.email && (
                  <p className="mt-4 text-xs text-slate-500">
                    Need to change or cancel? Email{" "}
                    <a className="text-emerald-700 underline" href={`mailto:${BUSINESS.email}`}>
                      {BUSINESS.email}
                    </a>
                    .
                  </p>
                )}
              </div>
            </div>
          </section>
        )}

        {/* ================= GUIDES ================= */}
        {tab === "guides" && (
          <section className="space-y-8">
            <div>
              <h2 className="mb-2 text-3xl font-bold text-slate-900">Pet Care Guides</h2>
              <p className="text-slate-600">Practical advice to keep your pets healthy and happy. Always ask your vet about health concerns.</p>
            </div>

            <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
              <input className={`${inputCls} md:max-w-sm`} placeholder="🔍 Search guides…" value={guideQuery} onChange={(e) => setGuideQuery(e.target.value)} />
              <div className="flex flex-wrap gap-2">
                {GUIDE_CATEGORIES.map((c) => (
                  <Pill key={c} active={guideCat === c} onClick={() => setGuideCat(c)}>
                    {c}
                  </Pill>
                ))}
              </div>
            </div>

            {filteredGuides.length === 0 ? (
              <p className="text-slate-500">No guides match your search.</p>
            ) : (
              <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {filteredGuides.map((g) => {
                  const open = openGuide === g.id;
                  return (
                    <article key={g.id} className="group overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:shadow-lg">
                      <div className="relative h-44 overflow-hidden">
                        <Photo src={g.image} alt={g.title} fallback={g.icon} className="h-full w-full transition duration-500 group-hover:scale-105" />
                        <span className="absolute right-3 top-3 rounded-full bg-amber-100 px-3 py-1 text-xs font-medium text-amber-800 shadow">{g.category}</span>
                      </div>
                      <div className="p-6">
                        <h3 className="mb-2 text-lg font-bold">{g.title}</h3>
                        <p className="mb-4 text-sm text-slate-600">{g.summary}</p>
                        {open && (
                          <ul className="mb-4 space-y-2">
                            {g.tips.map((tip) => (
                              <li key={tip} className="flex gap-2 text-sm">
                                <span className="text-emerald-600">✔</span>
                                {tip}
                              </li>
                            ))}
                          </ul>
                        )}
                        <button onClick={() => setOpenGuide(open ? null : g.id)} className="text-sm font-semibold text-emerald-700 hover:underline">
                          {open ? "Show less ▲" : "Read tips ▼"}
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {/* ================= SHOP ================= */}
        {tab === "shop" && (
          <section className="space-y-8">
            <div>
              <h2 className="mb-2 text-3xl font-bold text-slate-900">Pet Shop</h2>
              <p className="text-slate-600">Free shipping on orders over {money(SHIPPING.freeOver)}. We ship within the US.</p>
            </div>

            {lastOrder && (
              <div className="rounded-xl bg-emerald-50 px-4 py-3 text-emerald-800">
                <p className="font-semibold">✅ Thank you! Your payment went through and your order is confirmed.</p>
                <p className="mt-1 text-sm">
                  Total {money(lastOrder.total)} · Shipping to {lastOrder.address.fullName}, {lastOrder.address.street}
                  {lastOrder.address.apt ? `, ${lastOrder.address.apt}` : ""}, {lastOrder.address.city}, {lastOrder.address.state}{" "}
                  {lastOrder.address.zip} · Arrives in {lastOrder.eta}
                </p>
                <p className="mt-1 text-xs">PayPal transaction ID: {lastOrder.transactionId} — PayPal has emailed you a receipt.</p>
              </div>
            )}

            <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
              <div className="flex flex-wrap gap-2">
                {PRODUCT_CATEGORIES.map((c) => (
                  <Pill key={c} active={productCat === c} onClick={() => setProductCat(c)}>
                    {c}
                  </Pill>
                ))}
              </div>
              <select className={`${inputCls} md:w-48`} value={sort} onChange={(e) => setSort(e.target.value as "featured" | "low" | "high")}>
                <option value="featured">Featured</option>
                <option value="low">Price: Low to High</option>
                <option value="high">Price: High to Low</option>
              </select>
            </div>

            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {filteredProducts.map((p) => {
                const inCart = cart.find((i) => i.product.id === p.id)?.qty ?? 0;
                return (
                  <div key={p.id} className="flex flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                    <div className="group mb-4 aspect-square overflow-hidden rounded-xl bg-amber-50">
                      <Photo src={p.image} alt={p.name} fallback={p.icon} className="h-full w-full transition duration-500 group-hover:scale-105" />
                    </div>
                    <span className="mb-1 text-xs font-medium uppercase tracking-wide text-slate-500">{p.category}</span>
                    <h3 className="mb-3 flex-1 font-semibold">{p.name}</h3>
                    <div className="flex items-center justify-between">
                      <span className="text-lg font-bold text-emerald-700">{money(p.price)}</span>
                      <button onClick={() => addToCart(p)} className="rounded-full bg-emerald-600 px-4 py-1.5 text-sm font-semibold text-white hover:bg-emerald-700">
                        {inCart > 0 ? `Add (${inCart})` : "Add"}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 py-6 text-sm text-slate-500 md:flex-row">
          <p>
            🐾 {BUSINESS.name} ©{year ? ` ${year}` : ""}
            {BUSINESS.email && (
              <>
                {" · "}
                <a className="hover:text-emerald-700" href={`mailto:${BUSINESS.email}`}>
                  {BUSINESS.email}
                </a>
              </>
            )}
            {BUSINESS.phone && <> · {BUSINESS.phone}</>}
          </p>
          <nav className="flex gap-4">
            <Link className="hover:text-emerald-700" href="/policies">
              Shipping & Refunds
            </Link>
            <Link className="hover:text-emerald-700" href="/terms">
              Terms
            </Link>
            <Link className="hover:text-emerald-700" href="/privacy">
              Privacy
            </Link>
          </nav>
        </div>
      </footer>

      {/* ================= CART DRAWER ================= */}
      {cartOpen && (
        <div className="fixed inset-0 z-40 flex justify-end">
          <div className="absolute inset-0 bg-black/40" onClick={() => setCartOpen(false)} />
          <aside className="relative flex h-full w-full max-w-md flex-col bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 p-5">
              <h2 className="text-xl font-bold">
                {checkoutStep === "cart" ? `Your Cart (${cartCount})` : checkoutStep === "shipping" ? "Shipping Details" : "Checkout"}
              </h2>
              <button onClick={() => setCartOpen(false)} className="text-2xl text-slate-500 hover:text-slate-800" aria-label="Close cart">
                ×
              </button>
            </div>

            {cart.length > 0 && (
              <ol className="flex items-center gap-2 border-b border-slate-100 px-5 py-3 text-xs font-medium">
                {(["cart", "shipping", "checkout"] as const).map((step, i, all) => {
                  const current = all.indexOf(checkoutStep);
                  return (
                    <li key={step} className="flex flex-1 items-center gap-2">
                      <span className={`flex h-6 w-6 items-center justify-center rounded-full ${i <= current ? "bg-emerald-600 text-white" : "bg-slate-200 text-slate-500"}`}>
                        {i < current ? "✓" : i + 1}
                      </span>
                      <span className={i <= current ? "text-slate-800" : "text-slate-400"}>
                        {step === "cart" ? "Cart" : step === "shipping" ? "Shipping" : "Checkout"}
                      </span>
                      {i < all.length - 1 && <span className="h-px flex-1 bg-slate-200" />}
                    </li>
                  );
                })}
              </ol>
            )}

            <div className="flex-1 overflow-y-auto p-5">
              {cart.length === 0 ? (
                <div className="py-16 text-center text-slate-500">
                  <div className="mb-3 text-5xl">🛒</div>
                  <p>Your cart is empty.</p>
                  <button
                    onClick={() => {
                      setCartOpen(false);
                      setTab("shop");
                    }}
                    className="mt-4 font-semibold text-emerald-700 hover:underline"
                  >
                    Start shopping →
                  </button>
                </div>
              ) : checkoutStep === "checkout" ? (
                <div className="space-y-5">
                  <div className="rounded-xl border border-slate-200 p-4 text-sm">
                    <div className="mb-1 flex items-center justify-between">
                      <p className="font-semibold">Ship to</p>
                      <button onClick={() => setCheckoutStep("shipping")} className="text-xs font-semibold text-emerald-700 hover:underline">
                        Edit
                      </button>
                    </div>
                    <p>{address.fullName}</p>
                    <p className="text-slate-600">
                      {address.street}
                      {address.apt ? `, ${address.apt}` : ""}, {address.city}, {address.state} {address.zip}
                    </p>
                    <p className="mt-1 text-emerald-700">🚚 Arrives in {deliveryEstimate(address.state)}</p>
                  </div>

                  <div className="rounded-xl border border-slate-200 p-4 text-sm">
                    <div className="mb-2 flex items-center justify-between">
                      <p className="font-semibold">Items ({cartCount})</p>
                      <button onClick={() => setCheckoutStep("cart")} className="text-xs font-semibold text-emerald-700 hover:underline">
                        Edit
                      </button>
                    </div>
                    <ul className="space-y-2">
                      {cart.map(({ product, qty }) => (
                        <li key={product.id} className="flex items-center gap-3">
                          <Photo src={product.image} alt={product.name} fallback={product.icon} className="h-10 w-10 shrink-0 rounded-md text-xl" />
                          <span className="flex-1">
                            {product.name} <span className="text-slate-500">× {qty}</span>
                          </span>
                          <span className="font-medium">{money(product.price * qty)}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div>
                    <p className="mb-3 font-semibold">💳 Payment</p>
                    <PayPalCheckout
                      getOrderBody={() => ({ kind: "cart", items: cart.map((i) => ({ id: i.product.id, qty: i.qty })), address })}
                      onPaid={onOrderPaid}
                    />
                  </div>
                </div>
              ) : checkoutStep === "shipping" ? (
                <div className="space-y-4">
                  <AddressFields
                    value={address}
                    onChange={(a) => {
                      setAddress(a);
                      setShipError("");
                    }}
                    locateLabel="Use my current location"
                  />
                  {address.state && (
                    <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">
                      🚚 Estimated delivery to {US_STATES[address.state]}: <strong>{deliveryEstimate(address.state)}</strong>
                    </p>
                  )}
                  {shipError && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{shipError}</p>}
                </div>
              ) : (
                <ul className="space-y-4">
                  {cart.map(({ product, qty }) => (
                    <li key={product.id} className="flex items-center gap-4">
                      <Photo src={product.image} alt={product.name} fallback={product.icon} className="h-14 w-14 shrink-0 rounded-lg text-3xl" />
                      <div className="flex-1">
                        <p className="font-medium">{product.name}</p>
                        <p className="text-sm text-slate-500">{money(product.price)}</p>
                        <div className="mt-1 flex items-center gap-2">
                          <button onClick={() => changeQty(product.id, -1)} className="h-7 w-7 rounded-full border border-slate-300 hover:border-emerald-500">
                            −
                          </button>
                          <span className="w-6 text-center">{qty}</span>
                          <button onClick={() => changeQty(product.id, 1)} className="h-7 w-7 rounded-full border border-slate-300 hover:border-emerald-500">
                            +
                          </button>
                          <button onClick={() => removeFromCart(product.id)} className="ml-auto text-xs text-red-600 hover:underline">
                            Remove
                          </button>
                        </div>
                      </div>
                      <p className="w-16 text-right font-semibold">{money(product.price * qty)}</p>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {cart.length > 0 && (
              <div className="space-y-2 border-t border-slate-200 p-5 text-sm">
                <div className="flex justify-between">
                  <span>Subtotal</span>
                  <span>{money(totals.subtotal)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Shipping</span>
                  <span>{totals.shipping === 0 ? "Free" : money(totals.shipping)}</span>
                </div>
                {totals.tax > 0 && (
                  <div className="flex justify-between">
                    <span>Tax</span>
                    <span>{money(totals.tax)}</span>
                  </div>
                )}
                {totals.subtotal < SHIPPING.freeOver && checkoutStep === "cart" && (
                  <p className="text-xs text-emerald-700">Add {money(SHIPPING.freeOver - totals.subtotal)} more for free shipping!</p>
                )}
                <div className="flex justify-between border-t border-slate-200 pt-2 text-base font-bold">
                  <span>Total</span>
                  <span>{money(totals.total)}</span>
                </div>
                {checkoutStep === "cart" && (
                  <button
                    onClick={() => setCheckoutStep("shipping")}
                    className="mt-2 w-full rounded-full bg-emerald-600 py-3 font-semibold text-white hover:bg-emerald-700"
                  >
                    Continue to shipping →
                  </button>
                )}
                {checkoutStep === "shipping" && (
                  <div className="mt-2 flex gap-2">
                    <button onClick={() => setCheckoutStep("cart")} className="rounded-full border border-slate-300 px-5 py-3 font-semibold hover:border-emerald-500">
                      ← Back
                    </button>
                    <button onClick={continueToCheckout} className="flex-1 rounded-full bg-emerald-600 py-3 font-semibold text-white hover:bg-emerald-700">
                      Continue to checkout →
                    </button>
                  </div>
                )}
                {checkoutStep === "checkout" && (
                  <button onClick={() => setCheckoutStep("shipping")} className="mt-2 text-sm font-semibold text-emerald-700 hover:underline">
                    ← Back to shipping
                  </button>
                )}
              </div>
            )}
          </aside>
        </div>
      )}
    </div>
  );
}
