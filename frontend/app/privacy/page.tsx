import { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Privacy Policy - AgriSense',
  description: 'How AgriSense collects, protects, and lets you delete your data across web and mobile.',
};

export default function PrivacyPolicyPage() {
  return (
    <main className="min-h-screen bg-gray-50 py-14 px-4">
      <div className="max-w-3xl mx-auto bg-white rounded-2xl shadow-sm border border-gray-200 p-8 sm:p-10 space-y-8">
        <div>
          <p className="text-sm font-medium text-green-700 mb-2">AgriSense Legal</p>
          <h1 className="text-3xl sm:text-4xl font-bold text-gray-900">Privacy Policy</h1>
          <p className="text-sm text-gray-500 mt-2">
            Effective date: 2026-12-28 &middot; Applies to AgriSense web and mobile applications
          </p>
        </div>

        <section className="space-y-2">
          <h2 className="text-xl font-semibold text-gray-900">1. Information We Collect</h2>
          <ul className="list-disc pl-5 text-gray-700 space-y-1 text-sm leading-relaxed">
            <li>Account details: name, email address, optional phone number, and hashed password (never stored in plaintext).</li>
            <li>Farm records: optional farm names, locations/coordinates, acreage, crop interests, and calendar tasks entered by you.</li>
            <li>Uploaded media: leaf photographs for disease screening and optional documents or images attached to the AI assistant.</li>
            <li>Session tokens: stored securely (HTTP-only cookies / Android Keystore / iOS Keychain) for authenticated access.</li>
          </ul>
        </section>

        <section id="security" className="space-y-2 scroll-mt-24">
          <h2 className="text-xl font-semibold text-gray-900">2. Permissions & Security</h2>
          <ul className="list-disc pl-5 text-gray-700 space-y-1 text-sm leading-relaxed">
            <li><strong>Camera & Photos:</strong> Requested only when you capture or select a leaf image or chat attachment.</li>
            <li><strong>Location (GPS):</strong> Requested only when you trigger location-based weather or crop lookup.</li>
            <li><strong>Microphone & Speech Recognition (Mobile):</strong> Requested only when you tap voice input in the AI assistant.</li>
            <li><strong>Biometrics (Mobile):</strong> Used only when you explicitly enable App Lock in Profile settings.</li>
            <li>All uploaded images are validated by type, size, and magic bytes. We do not sell personal data or include third-party ad trackers.</li>
          </ul>
        </section>

        <section id="cookies" className="space-y-2 scroll-mt-24">
          <h2 className="text-xl font-semibold text-gray-900">3. Cookies & Local Storage</h2>
          <p className="text-sm text-gray-700 leading-relaxed">
            AgriSense uses essential cookies, local storage, or on-device SQLite solely for session authentication, language/theme preferences, and offline caching of weather and farm tasks. We do not use advertising cookies.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-xl font-semibold text-gray-900">4. Third-Party Processors</h2>
          <p className="text-sm text-gray-700 leading-relaxed">
            Depending on features you invoke, AgriSense communicates with weather providers (Open-Meteo), AI model providers (Gemini / OpenRouter), geocoding services (OpenStreetMap Nominatim), and our PostgreSQL database host.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-xl font-semibold text-gray-900">5. Account Deletion</h2>
          <p className="text-sm text-gray-700 leading-relaxed">
            You can permanently delete your account inside the mobile app via <strong>Profile &rarr; Privacy &amp; Security &rarr; Delete Account</strong> (requires your password and literal <code>DELETE</code> confirmation), or reach out via our{' '}
            <Link href="/contact" className="text-green-700 underline">Contact page</Link>.
          </p>
        </section>

        <div className="pt-4 border-t border-gray-200 flex items-center justify-between text-sm">
          <Link href="/" className="text-green-700 font-medium hover:underline">&larr; Back to Home</Link>
          <Link href="/terms" className="text-gray-600 hover:text-gray-900 hover:underline">Terms of Service</Link>
        </div>
      </div>
    </main>
  );
}
