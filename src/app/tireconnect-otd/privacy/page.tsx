import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'TireConnect OTD Calculator Privacy | Warehouse Tire',
  description: 'How the Warehouse Tire employee TireConnect OTD Calculator extension handles tire quotes and retailer cart details.',
};

export default function TireConnectOtdPrivacyPage() {
  return (
    <main className="min-h-screen bg-gray-50 text-gray-800">
      <div className="mx-auto max-w-3xl px-4 py-12 sm:py-16">
        <Link href="/" className="text-blue-700 underline underline-offset-2">Warehouse Tire</Link>
        <h1 className="mt-6 text-3xl font-bold text-gray-950">TireConnect OTD Calculator privacy</h1>
        <p className="mt-3 text-base text-gray-600">Effective December 21, 2026</p>

        <div className="mt-8 space-y-8 rounded-lg bg-white p-6 shadow-sm sm:p-8">
          <section>
            <h2 className="text-xl font-semibold text-gray-950">What the extension does</h2>
            <p className="mt-3">
              TireConnect OTD Calculator is an employee tool for Warehouse Tire. It shows an out-the-door
              calculation and exact-tire competitor comparisons beside TireConnect results. When an employee
              opens Belle Tire or Discount Tire from a result card, the extension can read that retailer&apos;s
              visible cart and bring an installed total back to TireConnect for employee review. The extension
              does not place orders or change TireConnect prices.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-gray-950">Information used</h2>
            <ul className="mt-3 list-disc space-y-2 pl-6">
              <li>TireConnect tire identity, size, quantity, displayed price, and result-card details needed for the calculation and matching.</li>
              <li>Visible Belle Tire or Discount Tire product and cart details, including tire identity, quantity, installed total, taxes, fees, and optional tire-protection offer when shown.</li>
              <li>Employee-entered quote details, availability and not-carried status, store location, source link, and notes.</li>
            </ul>
            <p className="mt-3">The employee confirms a proposed cart quote before it is saved.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-gray-950">Storage and sharing</h2>
            <p className="mt-3">
              Settings and a profile identifier are stored in Chrome. A temporary browser-session record routes
              a captured cart amount back to the TireConnect tab that opened the retailer. Confirmed quote
              records are written to a folder the employee selects. Other people or systems with access to
              that folder can read its quote files. If employees select the same shared network folder, their
              browsers can read each other&apos;s saved quotes. The extension does not send saved quote records
              to a Warehouse Tire server, analytics service, or advertising service.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-gray-950">Control and retention</h2>
            <p className="mt-3">
              Employees can export their quote records from extension settings and manage or delete the JSON
              quote files in the selected folder. Settings can be removed by uninstalling the extension or
              clearing its Chrome storage. Temporary cart handoff state expires after 30 minutes. Saved quote
              records remain in the selected folder until someone with folder access removes them; the
              extension does not automatically delete them.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-gray-950">Chrome Web Store limited use</h2>
            <p className="mt-3">
              The use of information received from Google APIs will adhere to the Chrome Web Store User Data
              Policy, including the Limited Use requirements. The extension uses this information only to
              provide the employee pricing and comparison features described here.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-gray-950">Contact</h2>
            <p className="mt-3">
              Questions about this extension can be sent to{' '}
              <a href="mailto:privacy@warehousetiredirect.com" className="text-blue-700 underline underline-offset-2">
                privacy@warehousetiredirect.com
              </a>.
            </p>
          </section>
        </div>
      </div>
    </main>
  );
}
