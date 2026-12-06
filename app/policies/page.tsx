import type { Metadata } from "next";
import LegalPage from "@/components/LegalPage";
import { BUSINESS, SHIPPING, money } from "@/lib/catalog";

export const metadata: Metadata = { title: `Shipping & Refunds — ${BUSINESS.name}` };

// ⚠️ Review this page and adjust it to match how you actually run your business.
export default function PoliciesPage() {
  return (
    <LegalPage title="Shipping, Cancellations & Refunds">
      <h2>Shipping (shop orders)</h2>
      <ul>
        <li>We ship to addresses in the United States only.</li>
        <li>
          Shipping is {money(SHIPPING.flatRate)} per order, and free on orders of {money(SHIPPING.freeOver)} or more. Orders to Alaska and
          Hawaii have an extra {money(SHIPPING.remoteSurcharge)} charge.
        </li>
        <li>Orders are usually shipped within 2 business days. Estimated delivery times are shown at checkout and are not guaranteed.</li>
        <li>If your order arrives damaged or incorrect, contact us within 7 days with a photo and we&apos;ll replace it or refund you.</li>
      </ul>

      <h2>Returns (shop orders)</h2>
      <ul>
        <li>Unopened items can be returned within 30 days of delivery for a refund of the item price.</li>
        <li>For hygiene reasons, opened food, treats and grooming products can&apos;t be returned unless they were faulty.</li>
        <li>Contact us to start a return. Refunds go back to your original payment method within 5–10 business days of us receiving the item.</li>
      </ul>

      <h2>Services (grooming, walking, sitting, training)</h2>
      <ul>
        <li>Services are paid for when you book. We&apos;ll email you within 24 hours to confirm your appointment.</li>
        <li>If we can&apos;t make your requested time, we&apos;ll offer another time or give you a full refund.</li>
        <li>You can cancel for a full refund up to 24 hours before your appointment. Cancellations within 24 hours may not be refunded.</li>
        <li>Services are only available in {BUSINESS.serviceArea}.</li>
      </ul>
    </LegalPage>
  );
}
