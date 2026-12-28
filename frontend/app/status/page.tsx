'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { API_BASE_URL, ML_SERVICE_URL } from '@/lib/config/api';

type ServiceState = 'checking' | 'healthy' | 'unavailable';

export default function StatusPage() {
  const [backend, setBackend] = useState<{ state: ServiceState; detail?: string }>({ state: 'checking' });
  const [ml, setMl] = useState<{ state: ServiceState; detail?: string }>({ state: 'checking' });

  useEffect(() => {
    const check = async (baseUrl: string, label: string, setter: (v: { state: ServiceState; detail?: string }) => void) => {
      if (!baseUrl) {
        setter({ state: 'unavailable', detail: `${label} environment variable is not configured.` });
        return;
      }
      try {
        const res = await fetch(`${baseUrl}/health`, { cache: 'no-store' });
        if (!res.ok) {
          setter({ state: 'unavailable', detail: `HTTP ${res.status}` });
          return;
        }
        const data = await res.json();
        setter({ state: 'healthy', detail: data?.status || 'OK' });
      } catch {
        setter({ state: 'unavailable', detail: 'Unable to reach service' });
      }
    };

    check(API_BASE_URL, 'NEXT_PUBLIC_API_URL', setBackend);
    check(ML_SERVICE_URL, 'NEXT_PUBLIC_ML_SERVICE_URL', setMl);
  }, []);

  const badgeClass = (state: ServiceState) =>
    state === 'healthy'
      ? 'bg-green-100 text-green-800 border-green-200'
      : state === 'unavailable'
      ? 'bg-red-100 text-red-800 border-red-200'
      : 'bg-gray-100 text-gray-700 border-gray-200';

  return (
    <main className="min-h-screen bg-gray-50 py-14 px-4">
      <div className="max-w-2xl mx-auto bg-white rounded-2xl shadow-sm border border-gray-200 p-8 space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Service Status</h1>
          <p className="text-sm text-gray-600 mt-1">
            Live health checks against your configured API and ML environments.
          </p>
        </div>

        <div className="space-y-4">
          {[
            { name: 'Backend API Gateway', status: backend },
            { name: 'ML Inference Service', status: ml },
          ].map((svc) => (
            <div key={svc.name} className="flex items-center justify-between gap-4 p-4 rounded-xl border border-gray-200">
              <div>
                <p className="font-semibold text-gray-900">{svc.name}</p>
                {svc.status.detail ? (
                  <p className="text-xs text-gray-500 mt-0.5">{svc.status.detail}</p>
                ) : null}
              </div>
              <span className={`px-3 py-1 rounded-full text-xs font-semibold border capitalize ${badgeClass(svc.status.state)}`}>
                {svc.status.state}
              </span>
            </div>
          ))}
        </div>

        <div className="pt-4 border-t border-gray-200 text-sm">
          <Link href="/" className="text-green-700 font-medium hover:underline">&larr; Back to Home</Link>
        </div>
      </div>
    </main>
  );
}
