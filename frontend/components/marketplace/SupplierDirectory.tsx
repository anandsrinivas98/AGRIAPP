'use client';
import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import {
  MagnifyingGlassIcon,
  MapPinIcon,
  PhoneIcon,
  BuildingStorefrontIcon,
  PlusCircleIcon,
} from '@heroicons/react/24/outline';
import { API_BASE_URL } from '@/lib/config/api';
import { formatINR } from '@/lib/utils/currencyFormatter';

interface RealSellerListing {
  id: string;
  title: string;
  description?: string;
  category?: string;
  location?: string;
  price?: number;
  contactPhone?: string;
  user?: { firstName?: string; lastName?: string };
}

const SupplierDirectory = React.memo(function SupplierDirectory() {
  const [listings, setListings] = useState<RealSellerListing[]>([]);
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
        const rows: RealSellerListing[] = Array.isArray(data) ? data : data?.data || [];
        if (active) setListings(rows);
      } catch (err) {
        console.error('Failed to load community sellers:', err);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const filtered = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return listings.filter(
      (item) =>
        !q ||
        item.title.toLowerCase().includes(q) ||
        (item.location || '').toLowerCase().includes(q) ||
        (item.category || '').toLowerCase().includes(q)
    );
  }, [listings, searchTerm]);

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
          <h2 className="text-2xl font-bold text-gray-900">Supplier & Seller Directory</h2>
          <p className="text-sm text-gray-600">
            Real community sellers and listings from AgriSense farmers — zero fabricated contacts.
          </p>
        </div>
        <Link
          href="/features/farmer-forum?tab=marketplace"
          className="inline-flex items-center gap-2 px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-xl text-sm font-semibold transition-colors"
        >
          <PlusCircleIcon className="w-4 h-4" />
          <span>Add Listing</span>
        </Link>
      </div>

      <div className="relative max-w-md">
        <MagnifyingGlassIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
        <input
          type="text"
          aria-label="Search sellers or location"
          placeholder="Search sellers, category, or location..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full pl-10 pr-4 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-green-500 outline-none"
        />
      </div>

      {filtered.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((item) => {
            const sellerName =
              [item.user?.firstName, item.user?.lastName].filter(Boolean).join(' ') || 'AgriSense Seller';
            return (
              <div
                key={item.id}
                className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6 flex flex-col gap-3"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center shrink-0">
                    <BuildingStorefrontIcon className="w-5 h-5 text-green-700" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-semibold text-gray-900 truncate">{sellerName}</h3>
                    <p className="text-xs text-gray-500 capitalize">{item.category || 'Listing'}</p>
                  </div>
                </div>
                <p className="text-sm font-medium text-gray-900">{item.title}</p>
                {item.description ? (
                  <p className="text-xs text-gray-600 line-clamp-2">{item.description}</p>
                ) : null}
                {typeof item.price === 'number' ? (
                  <p className="text-lg font-bold text-green-700">{formatINR(item.price)}</p>
                ) : null}
                {item.location ? (
                  <div className="flex items-center gap-1.5 text-xs text-gray-600">
                    <MapPinIcon className="w-4 h-4 text-gray-400" />
                    <span>{item.location}</span>
                  </div>
                ) : null}
                {item.contactPhone ? (
                  <a
                    href={`tel:${item.contactPhone}`}
                    className="mt-auto inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg text-sm font-medium"
                  >
                    <PhoneIcon className="w-4 h-4" />
                    <span>{item.contactPhone}</span>
                  </a>
                ) : null}
              </div>
            );
          })}
        </div>
      ) : (
        <div className="text-center py-14 bg-gray-50 rounded-2xl border border-dashed border-gray-300 px-4">
          <BuildingStorefrontIcon className="w-12 h-12 text-gray-400 mx-auto mb-3" />
          <h3 className="text-lg font-semibold text-gray-900 mb-1">
            No supplier listings yet
          </h3>
          <p className="text-sm text-gray-600 max-w-md mx-auto mb-5">
            Demo US supplier entries have been removed so only real community sellers appear here.
          </p>
          <Link
            href="/features/farmer-forum?tab=marketplace"
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-green-600 hover:bg-green-700 text-white rounded-xl text-sm font-semibold"
          >
            Post a Listing in Community Marketplace
          </Link>
        </div>
      )}
    </div>
  );
});

export default SupplierDirectory;
