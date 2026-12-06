// SERVER ONLY — never import this file from a "use client" component.
// Reads the secret PayPal credentials from environment variables.

const BASE =
  process.env.PAYPAL_ENV === "live" ? "https://api-m.paypal.com" : "https://api-m.sandbox.paypal.com";

async function getAccessToken() {
  const id = process.env.NEXT_PUBLIC_PAYPAL_CLIENT_ID;
  const secret = process.env.PAYPAL_CLIENT_SECRET;
  if (!id || !secret) throw new Error("PayPal is not configured (missing client ID or secret).");

  const res = await fetch(`${BASE}/v1/oauth2/token`, {
    method: "POST",
    headers: {
      Authorization: `Basic ${Buffer.from(`${id}:${secret}`).toString("base64")}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: "grant_type=client_credentials",
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`PayPal auth failed (${res.status})`);
  const data = (await res.json()) as { access_token: string };
  return data.access_token;
}

export async function paypalRequest<T = unknown>(path: string, body: unknown, requestId?: string): Promise<T> {
  const token = await getAccessToken();
  const res = await fetch(`${BASE}${path}`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      Prefer: "return=representation",
      ...(requestId ? { "PayPal-Request-Id": requestId } : {}),
    },
    body: JSON.stringify(body),
    cache: "no-store",
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    console.error("PayPal API error", res.status, JSON.stringify(data));
    const issue = (data as { details?: { issue?: string; description?: string }[] }).details?.[0];
    throw new PayPalError(issue?.description || `PayPal request failed (${res.status})`, issue?.issue);
  }
  return data as T;
}

export class PayPalError extends Error {
  constructor(message: string, public issue?: string) {
    super(message);
  }
}

export const amount = (value: number) => ({ currency_code: "USD", value: value.toFixed(2) });
export const clip = (s: string, max = 127) => (s.length > max ? s.slice(0, max - 1) + "…" : s);
