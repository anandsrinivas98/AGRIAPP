import { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Terms of Service - AgriSense',
  description: 'Terms, agricultural disclaimer, and acceptable use policies for AgriSense.',
};

export default function TermsOfServicePage() {
  return (
    <main className="min-h-screen bg-gray-50 py-14 px-4">
      <div className="max-w-3xl mx-auto bg-white rounded-2xl shadow-sm border border-gray-200 p-8 sm:p-10 space-y-8">
        <div>
          <p className="text-sm font-medium text-green-700 mb-2">AgriSense Legal</p>
          <h1 className="text-3xl sm:text-4xl font-bold text-gray-900">Terms of Service</h1>
          <p className="text-sm text-gray-500 mt-2">
            Effective date: 2026-12-28 &middot; Applies to AgriSense web and mobile applications
          </p>
        </div>

        <section className="space-y-2">
          <h2 className="text-xl font-semibold text-gray-900">1. Agricultural Disclaimer</h2>
          <p className="text-sm text-gray-700 leading-relaxed">
            AgriSense provides AI-assisted crop recommendations, weather forecasts, yield estimates, and plant disease screening to support farmer decision-making. <strong>Model confidence scores are not guaranteed diagnostic accuracy.</strong> Always verify major crop, chemical, fertilizer, or financial decisions with local soil testing, product labels, or a qualified agronomist / agricultural officer.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-xl font-semibold text-gray-900">2. Accounts & Acceptable Use</h2>
          <ul className="list-disc pl-5 text-gray-700 space-y-1 text-sm leading-relaxed">
            <li>Keep your login credentials secure and do not share authentication tokens.</li>
            <li>Do not upload malware, disguised executables, or unlawful content.</li>
            <li>Community forum discussions and marketplace listings are user-generated and distinct from verified mandi price proxies.</li>
          </ul>
        </section>

        <section className="space-y-2">
          <h2 className="text-xl font-semibold text-gray-900">3. Service Availability</h2>
          <p className="text-sm text-gray-700 leading-relaxed">
            Weather, AI chatbot, market prices, and ML inference rely on external providers and network availability. When a live provider is unavailable, AgriSense labels cached or fallback responses clearly instead of presenting fabricated agricultural data.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-xl font-semibold text-gray-900">4. Termination & Contact</h2>
          <p className="text-sm text-gray-700 leading-relaxed">
            You may stop using AgriSense and permanently delete your account at any time in mobile settings or by reaching out via our{' '}
            <Link href="/contact" className="text-green-700 underline">Contact page</Link>.
          </p>
        </section>

        <div className="pt-4 border-t border-gray-200 flex items-center justify-between text-sm">
          <Link href="/" className="text-green-700 font-medium hover:underline">&larr; Back to Home</Link>
          <Link href="/privacy" className="text-gray-600 hover:text-gray-900 hover:underline">Privacy Policy</Link>
        </div>
      </div>
    </main>
  );
}
