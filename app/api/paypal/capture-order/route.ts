import { PayPalError, paypalRequest } from "@/lib/paypal";

type CaptureResult = {
  id: string;
  status: string;
  payer?: { email_address?: string; name?: { given_name?: string } };
  purchase_units?: {
    payments?: { captures?: { id: string; status: string; amount?: { value: string } }[] };
  }[];
};

export async function POST(request: Request) {
  let orderID = "";
  try {
    ({ orderID } = await request.json());
  } catch {
    return Response.json({ error: "Invalid request." }, { status: 400 });
  }
  if (!orderID || !/^[A-Z0-9]+$/i.test(orderID)) return Response.json({ error: "Invalid order." }, { status: 400 });

  try {
    // Using the order ID as the request ID makes retries safe (no double charge).
    const result = await paypalRequest<CaptureResult>(`/v2/checkout/orders/${orderID}/capture`, {}, `capture-${orderID}`);
    const capture = result.purchase_units?.[0]?.payments?.captures?.[0];
    return Response.json({
      status: result.status,
      captureStatus: capture?.status,
      captureId: capture?.id,
      amount: capture?.amount?.value,
      payerName: result.payer?.name?.given_name,
    });
  } catch (err) {
    if (err instanceof PayPalError) {
      // INSTRUMENT_DECLINED means the buyer can pick another funding source and retry.
      return Response.json({ error: err.message, issue: err.issue }, { status: 422 });
    }
    console.error("capture-order failed", err);
    return Response.json({ error: "We couldn't confirm your payment. Please check your PayPal account before trying again." }, { status: 500 });
  }
}
