import type { Metadata } from "next";
import LegalPage from "@/components/LegalPage";
import { BUSINESS } from "@/lib/catalog";

export const metadata: Metadata = { title: `Privacy Policy — ${BUSINESS.name}` };

// ⚠️ Plain-language starting point, not legal advice. Update it if you add analytics, email marketing, etc.
export default function PrivacyPage() {
  return (
    <LegalPage title="Privacy Policy">
      <h2>What we collect</h2>
      <ul>
        <li>Your name, email, phone number and address, when you place an order or book a service.</li>
        <li>Details about your pet that you give us (name, type, notes) so we can care for them.</li>
        <li>
          If you use &quot;Use my current location&quot;, your browser shares your approximate location once, which is sent to OpenStreetMap
          to look up your address. We don&apos;t store your location.
        </li>
      </ul>

      <h2>Payments</h2>
      <p>
        Payments are handled by PayPal. Your card or PayPal account details go directly to PayPal and are never seen or stored by us.
        PayPal&apos;s own privacy policy applies to that information.
      </p>

      <h2>How we use it</h2>
      <ul>
        <li>To ship your order, provide your service, and contact you about it.</li>
        <li>We don&apos;t sell your personal information or share it with anyone except as needed to do the above (for example, a shipping carrier).</li>
      </ul>

      <h2>Your choices</h2>
      <p>You can ask us to see, correct, or delete the information we hold about you at any time by contacting us.</p>
    </LegalPage>
  );
}
