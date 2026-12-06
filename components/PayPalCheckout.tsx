"use client";

import { useEffect, useRef, useState } from "react";

/* Minimal types for the PayPal JS SDK we use */
type PayPalActions = { restart: () => void };
type PayPalButtonsInstance = { render: (el: HTMLElement) => Promise<void>; close: () => Promise<void>; isEligible: () => boolean };
type PayPalNamespace = {
  Buttons: (opts: {
    style?: Record<string, string | number>;
    createOrder: () => Promise<string>;
    onApprove: (data: { orderID: string }, actions: PayPalActions) => Promise<void>;
    onCancel?: () => void;
    onError?: (err: unknown) => void;
  }) => PayPalButtonsInstance;
};
declare global {
  interface Window {
    paypal?: PayPalNamespace;
  }
}

const CLIENT_ID = process.env.NEXT_PUBLIC_PAYPAL_CLIENT_ID;
let sdkPromise: Promise<PayPalNamespace> | null = null;

function loadPayPal(): Promise<PayPalNamespace> {
  if (window.paypal) return Promise.resolve(window.paypal);
  if (sdkPromise) return sdkPromise;
  sdkPromise = new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = `https://www.paypal.com/sdk/js?client-id=${encodeURIComponent(CLIENT_ID ?? "")}&currency=USD&intent=capture&components=buttons`;
    s.async = true;
    s.onload = () => (window.paypal ? resolve(window.paypal) : reject(new Error("PayPal failed to load")));
    s.onerror = () => {
      sdkPromise = null;
      reject(new Error("PayPal failed to load"));
    };
    document.body.appendChild(s);
  });
  return sdkPromise;
}

export type PaymentResult = { orderID: string; captureId?: string; amount?: string };

/**
 * Renders PayPal (and debit/credit card) buttons.
 * `getOrderBody` returns what is sent to /api/paypal/create-order —
 * the server re-calculates the price, so the browser can't change it.
 */
export default function PayPalCheckout({
  getOrderBody,
  onPaid,
  disabled = false,
}: {
  getOrderBody: () => unknown;
  onPaid: (r: PaymentResult) => void;
  disabled?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [message, setMessage] = useState("");

  // Keep the latest callbacks without re-rendering the PayPal buttons
  const bodyRef = useRef(getOrderBody);
  const paidRef = useRef(onPaid);
  useEffect(() => {
    bodyRef.current = getOrderBody;
    paidRef.current = onPaid;
  });

  useEffect(() => {
    if (!CLIENT_ID) {
      setStatus("error");
      setMessage("Checkout is turned off in this demo. No payment can be taken.");
      return;
    }
    let buttons: PayPalButtonsInstance | null = null;
    let cancelled = false;

    loadPayPal()
      .then((paypal) => {
        if (cancelled || !ref.current) return;
        buttons = paypal.Buttons({
          style: { layout: "vertical", shape: "pill", label: "pay", height: 45 },
          createOrder: async () => {
            setMessage("");
            const res = await fetch("/api/paypal/create-order", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(bodyRef.current()),
            });
            const data = await res.json();
            if (!res.ok || !data.id) {
              setMessage(data.error || "Could not start payment.");
              throw new Error(data.error || "create-order failed");
            }
            return data.id as string;
          },
          onApprove: async ({ orderID }, actions) => {
            const res = await fetch("/api/paypal/capture-order", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ orderID }),
            });
            const data = await res.json();
            if (data.issue === "INSTRUMENT_DECLINED") {
              setMessage("That payment method was declined. Please try another one.");
              return actions.restart();
            }
            if (!res.ok || data.captureStatus !== "COMPLETED") {
              setMessage(
                data.captureStatus === "PENDING"
                  ? "Your payment is pending review by PayPal. We'll email you once it clears."
                  : data.error || "Payment could not be completed."
              );
              return;
            }
            paidRef.current({ orderID, captureId: data.captureId, amount: data.amount });
          },
          onCancel: () => setMessage("Payment cancelled — you haven't been charged."),
          onError: (err) => {
            console.error(err);
            setMessage((m) => m || "Something went wrong with PayPal. Please try again.");
          },
        });
        if (ref.current) {
          ref.current.innerHTML = "";
          return buttons.render(ref.current).then(() => !cancelled && setStatus("ready"));
        }
      })
      .catch(() => {
        if (cancelled) return;
        setStatus("error");
        setMessage("Couldn't load PayPal. Check your connection and refresh the page.");
      });

    return () => {
      cancelled = true;
      buttons?.close().catch(() => {});
    };
  }, []);

  return (
    <div className="space-y-2">
      {status === "loading" && <p className="text-center text-sm text-slate-500">Loading secure payment…</p>}
      <div ref={ref} className={disabled ? "pointer-events-none opacity-50" : ""} />
      {message && <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">{message}</p>}
      {status !== "error" && (
        <p className="text-center text-xs text-slate-500">🔒 Secure checkout by PayPal. Pay with PayPal or a debit/credit card.</p>
      )}
    </div>
  );
}
