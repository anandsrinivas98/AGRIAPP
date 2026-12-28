'use client';
import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { motion } from 'framer-motion';
import {
  MagnifyingGlassIcon,
  ArrowPathIcon,
  BuildingStorefrontIcon,
} from '@heroicons/react/24/outline';
import { marketDataService } from '@/lib/services/marketDataService';
import { formatINR } from '@/lib/utils/currencyFormatter';
import { CommodityPrice } from '@/lib/types/marketData';

const LivePrices = React.memo(function LivePrices() {
  const [prices, setPrices] = useState<CommodityPrice[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedState, setSelectedState] = useState('all');
  const [sortConfig, setSortConfig] = useState<{ key: 'name' | 'market' | 'currentPrice' | 'high24h'; direction: 'asc' | 'desc' }>({
    key: 'name',
    direction: 'asc',
  });
  const [lastRefresh, setLastRefresh] = useState(new Date());

  const fetchPrices = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const realPrices = await marketDataService.getCommodityPrices({ limit: 50 });
      setPrices(realPrices);
      setLastRefresh(new Date());
    } catch (err: any) {
      setError(err?.message || 'Unable to load live mandi prices right now.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPrices();
    const interval = setInterval(fetchPrices, 300000);
    return () => clearInterval(interval);
  }, [fetchPrices]);

  const states = useMemo(() => {
    const unique = Array.from(new Set(prices.map((p) => p.state).filter(Boolean))).sort();
    return ['all', ...unique];
  }, [prices]);

  const filteredPrices = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    const filtered = prices.filter((price) => {
      const matchesSearch =
        !q ||
        price.name.toLowerCase().includes(q) ||
        (price.market || '').toLowerCase().includes(q) ||
        (price.state || '').toLowerCase().includes(q) ||
        (price.category || '').toLowerCase().includes(q);
      const matchesState = selectedState === 'all' || price.state === selectedState;
      return matchesSearch && matchesState;
    });

    filtered.sort((a, b) => {
      const aVal = a[sortConfig.key];
      const bVal = b[sortConfig.key];
      if (typeof aVal === 'number' && typeof bVal === 'number') {
        return sortConfig.direction === 'asc' ? aVal - bVal : bVal - aVal;
      }
      const aStr = String(aVal || '').toLowerCase();
      const bStr = String(bVal || '').toLowerCase();
      return sortConfig.direction === 'asc' ? aStr.localeCompare(bStr) : bStr.localeCompare(aStr);
    });
    return filtered;
  }, [prices, searchTerm, selectedState, sortConfig]);

  const stats = useMemo(() => {
    const activeMandis = new Set(prices.map((p) => p.market).filter(Boolean)).size;
    const activeStates = new Set(prices.map((p) => p.state).filter(Boolean)).size;
    const avgModal =
      prices.length > 0
        ? prices.reduce((sum, p) => sum + (Number(p.currentPrice) || 0), 0) / prices.length
        : 0;
    const isLive = prices.some((p) => p.source !== 'fallback');
    return { activeMandis, activeStates, avgModal, isLive };
  }, [prices]);

  const handleSort = useCallback((key: 'name' | 'market' | 'currentPrice' | 'high24h') => {
    setSortConfig((prev) => ({
      key,
      direction: prev.key === key && prev.direction === 'asc' ? 'desc' : 'asc',
    }));
  }, []);

  const getSortIcon = (key: string) =>
    sortConfig.key === key ? (sortConfig.direction === 'asc' ? ' ↑' : ' ↓') : '';

  if (loading) {
    return (
      <div className="p-8 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600" />
      </div>
    );
  }

  return (
    <div className="p-8 space-y-8">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <h2 className="text-3xl font-bold text-gray-900">Live Mandi Prices</h2>
            <span
              className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                stats.isLive ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'
              }`}
            >
              {stats.isLive ? 'Live • Agmarknet' : 'Fallback Data'}
            </span>
          </div>
          <p className="text-sm text-gray-600">
            Last refreshed: {lastRefresh.toLocaleTimeString()} • Prices in INR per quintal
          </p>
        </div>
        <motion.button
          whileHover={{ scale: 1.03 }}
          whileTap={{ scale: 0.97 }}
          onClick={fetchPrices}
          disabled={loading}
          className="flex items-center gap-2 px-5 py-2.5 bg-green-600 text-white rounded-xl font-semibold hover:bg-green-700 shadow-sm transition-all disabled:opacity-50"
        >
          <ArrowPathIcon className="w-4 h-4" />
          <span>Refresh Prices</span>
        </motion.button>
      </div>

      {error ? (
        <div className="p-4 rounded-xl border border-yellow-200 bg-yellow-50 text-sm text-yellow-900">
          {error}
        </div>
      ) : null}

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <MagnifyingGlassIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
          <input
            type="text"
            aria-label="Search commodity, mandi, or state"
            placeholder="Search commodity, mandi, or state..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-green-500 focus:border-green-500 outline-none"
          />
        </div>
        <select
          aria-label="Filter by state"
          value={selectedState}
          onChange={(e) => setSelectedState(e.target.value)}
          className="bg-white border border-gray-300 rounded-xl px-4 py-2.5 text-sm text-gray-800 focus:ring-2 focus:ring-green-500 focus:border-green-500 outline-none"
        >
          {states.map((st) => (
            <option key={st} value={st}>
              {st === 'all' ? 'All States' : st}
            </option>
          ))}
        </select>
      </div>

      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto max-h-[28rem] overflow-y-auto">
          <table className="w-full min-w-[680px] border-collapse">
            <thead className="bg-gray-50 sticky top-0 z-10 border-b border-gray-200">
              <tr>
                <th
                  onClick={() => handleSort('name')}
                  className="px-5 py-3.5 text-left text-xs font-bold text-gray-600 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                >
                  Commodity{getSortIcon('name')}
                </th>
                <th
                  onClick={() => handleSort('market')}
                  className="px-5 py-3.5 text-left text-xs font-bold text-gray-600 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                >
                  Market / State{getSortIcon('market')}
                </th>
                <th
                  onClick={() => handleSort('currentPrice')}
                  className="px-5 py-3.5 text-right text-xs font-bold text-gray-600 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                >
                  Modal Price{getSortIcon('currentPrice')}
                </th>
                <th
                  onClick={() => handleSort('high24h')}
                  className="px-5 py-3.5 text-right text-xs font-bold text-gray-600 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                >
                  Min – Max Range{getSortIcon('high24h')}
                </th>
                <th className="px-5 py-3.5 text-left text-xs font-bold text-gray-600 uppercase tracking-wider">
                  Arrival
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filteredPrices.map((price, index) => (
                <tr key={price.id || index} className="hover:bg-green-50/40 transition-colors">
                  <td className="px-5 py-3.5">
                    <div className="text-sm font-semibold text-gray-900">{price.name}</div>
                    {price.category && price.category !== 'Mandi' ? (
                      <div className="text-xs text-gray-500">{price.category}</div>
                    ) : null}
                  </td>
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-1.5 text-sm text-gray-900">
                      <BuildingStorefrontIcon className="w-4 h-4 text-gray-400 shrink-0" />
                      <span>{price.market || '—'}</span>
                    </div>
                    {price.state ? <div className="text-xs text-gray-500 pl-5">{price.state}</div> : null}
                  </td>
                  <td className="px-5 py-3.5 text-right text-sm font-bold text-gray-900 whitespace-nowrap">
                    {formatINR(Number(price.currentPrice) || 0)}
                  </td>
                  <td className="px-5 py-3.5 text-right text-sm text-gray-700 whitespace-nowrap">
                    {price.low24h || price.high24h
                      ? `${formatINR(Number(price.low24h) || 0)} – ${formatINR(Number(price.high24h) || 0)}`
                      : '—'}
                  </td>
                  <td className="px-5 py-3.5 text-xs text-gray-600 whitespace-nowrap">
                    {price.volume || '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {filteredPrices.length === 0 ? (
          <div className="text-center py-12 text-sm text-gray-500">
            No commodities found matching your filter.
          </div>
        ) : null}
      </div>

      {/* Real stats computed from the loaded mandi records */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="bg-gradient-to-br from-green-50 to-white p-5 rounded-2xl border border-green-200">
          <div className="text-xs font-semibold uppercase tracking-wide text-gray-600 mb-1">Records Loaded</div>
          <div className="text-2xl font-bold text-gray-900">{prices.length}</div>
          <div className="text-xs text-green-700 mt-0.5">
            {stats.isLive ? 'Source: Agmarknet (data.gov.in)' : 'Offline fallback sample'}
          </div>
        </div>
        <div className="bg-gradient-to-br from-blue-50 to-white p-5 rounded-2xl border border-blue-200">
          <div className="text-xs font-semibold uppercase tracking-wide text-gray-600 mb-1">Active Mandis</div>
          <div className="text-2xl font-bold text-gray-900">{stats.activeMandis}</div>
          <div className="text-xs text-blue-700 mt-0.5">
            Across {stats.activeStates} state{stats.activeStates === 1 ? '' : 's'}
          </div>
        </div>
        <div className="bg-gradient-to-br from-emerald-50 to-white p-5 rounded-2xl border border-emerald-200">
          <div className="text-xs font-semibold uppercase tracking-wide text-gray-600 mb-1">Avg. Modal Price</div>
          <div className="text-2xl font-bold text-gray-900">{formatINR(stats.avgModal)}</div>
          <div className="text-xs text-gray-600 mt-0.5">Per quintal across loaded rows</div>
        </div>
      </div>
    </div>
  );
});

export default LivePrices;
