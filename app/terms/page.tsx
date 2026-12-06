import type { Metadata } from "next";
import Link from "next/link";
import LegalPage from "@/components/LegalPage";
import { BUSINESS } from "@/lib/catalog";

export const metadata: Metadata = { title: `Terms of Service — ${BUSINESS.name}` };

// ⚠️ This is a plain-language starting point, not legal advice. Have it reviewed before relying on it.
export default function TermsPage() {
  return (
    <LegalPage title="Terms of Service">
      <p>
        These terms apply when you use this website, buy products, or book services from {BUSINESS.name}. By placing an order or
        booking, you agree to them.
      </p>

      <h2>Orders and payment</h2>
      <ul>
        <li>All prices are in US dollars. Payments are processed securely by PayPal; we never see or store your card details.</li>
        <li>We may cancel and fully refund an order if an item is out of stock or a price was listed in error.</li>
      </ul>

      <h2>Services</h2>
      <ul>
        <li>Please tell us about your pet&apos;s health conditions, allergies, and behavior (for example, aggression or anxiety) when booking.</li>
        <li>We may decline or stop a service if your pet appears ill, injured, or unsafe to handle, and will refund the unused service.</li>
        <li>Our services are not veterinary care. In an emergency we will try to reach you and may take your pet to a vet.</li>
      </ul>

      <h2>Care guides</h2>
      <p>Our care guides are general information only and are not a substitute for advice from a licensed veterinarian.</p>

      <h2>Cancellations and refunds</h2>
      <p>
        See our{" "}
        <Link className="text-emerald-700 underline" href="/policies">
          Shipping, Cancellations &amp; Refunds
        </Link>{" "}
        page.
      </p>

      <h2>Changes</h2>
      <p>We may update these terms from time to time. The version on this page when you order or book is the one that applies.</p>
    </LegalPage>
  );
}
