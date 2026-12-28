'use client';
import { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  MagnifyingGlassIcon,
  MapPinIcon,
  TruckIcon,
  PlusCircleIcon,
} from '@heroicons/react/24/outline';
import { API_BASE_URL } from '@/lib/config/api';
import { formatINR } from '@/lib/utils/currencyFormatter';

interface MarketplaceListing {
  id: string;
  title: string;
  description?: string;
  category?: string;
  price?: number;
  location?: string;
  status?: string;
  contactPhone?: string;
}

export default function EquipmentMarketplace() {
  const [items, setItems] = useState<MarketplaceListing[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        setLoading(true);
        if (!API_BASE_URL) return;
        const res = await fetch(`${API_BASE_URL}/api/forum/marketplace?limit=30`);
        if (!res.ok) return;
        const data = await res.json();
        const rows: MarketplaceListing[] = Array.isArray(data) ? data : data?.data || [];
        const equip = rows.filter((r) =>
          /equip|tractor|harvester|tool|pump|irrigation|machinery|sprayer/i.test(
            `${r.category || ''} ${r.title || ''}`
          )
        );
        if (active) setItems(equip);
      } catch (err) {
        console.error('Failed to load equipment listings:', err);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const filtered = items.filter((item) => {
    const q = searchTerm.trim().toLowerCase();
    return (
      !q ||
      item.title.toLowerCase().includes(q) ||
      (item.location || '').toLowerCase().includes(q)
    );
  });

  if (loading) {
    return (
      <div className="p-8 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600" />
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Equipment Marketplace</h2>
          <p className="text-sm text-gray-600">
            Real community equipment listings priced in INR (₹) — zero placeholder ads.
          </p>
        </div>
        <Link
          href="/features/farmer-forum?tab=marketplace"
          className="inline-flex items-center gap-2 px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-xl text-sm font-semibold transition-colors"
        >
          <PlusCircleIcon className="w-4 h-4" />
          <span>Post Equipment</span>
        </Link>
      </div>

      <div className="relative max-w-md">
        <MagnifyingGlassIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
        <input
          type="text"
          aria-label="Search equipment"
          placeholder="Search equipment or location..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full pl-10 pr-4 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-green-500 outline-none"
        />
      </div>

      {filtered.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((item) => (
            <div
              key={item.id}
              className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6 space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                  {item.category || 'Equipment'}
                </span>
                {item.status ? (
                  <span className="text-xs text-gray-500 capitalize">{item.status}</span>
                ) : null}
              </div>
              <h3 className="text-lg font-semibold text-gray-900">{item.title}</h3>
              {item.description ? (
                <p className="text-sm text-gray-600 line-clamp-3">{item.description}</p>
              ) : null}
              <div className="text-2xl font-bold text-gray-900">
                {formatINR(Number(item.price) || 0)}
              </div>
              {item.location ? (
                <div className="flex items-center gap-1.5 text-sm text-gray-600">
                  <MapPinIcon className="w-4 h-4 text-gray-400" />
                  <span>{item.location}</span>
                </div>
              ) : null}
              {item.contactPhone ? (
                <a
                  href={`tel:${item.contactPhone}`}
                  className="inline-block mt-2 px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg text-sm font-medium"
                >
                  Call Seller
                </a>
              ) : null}
            </div>
          ))}
        </div>
      ) : (
        <div className="text-center py-14 bg-gray-50 rounded-2xl border border-dashed border-gray-300 px-4">
          <TruckIcon className="w-12 h-12 text-gray-400 mx-auto mb-3" />
          <h3 className="text-lg font-semibold text-gray-900 mb-1">
            No live equipment listings yet
          </h3>
          <p className="text-sm text-gray-600 max-w-md mx-auto mb-5">
            Demo US listings have been removed so only real farmer-posted equipment in India (INR ₹) appears here.
          </p>
          <Link
            href="/features/farmer-forum?tab=marketplace"
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-green-600 hover:bg-green-700 text-white rounded-xl text-sm font-semibold"
          >
            Browse or Post in Community Marketplace
          </Link>
        </div>
      )}
    </div>
  );
}
