'use client';
import { useState, useEffect, useMemo } from 'react';
import { motion } from 'framer-motion';
import {
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';
import {
  BuildingStorefrontIcon,
  ChartBarIcon,
  CurrencyRupeeIcon,
} from '@heroicons/react/24/outline';
import { marketDataService } from '@/lib/services/marketDataService';
import { formatINR } from '@/lib/utils/currencyFormatter';
import { CommodityPrice } from '@/lib/types/marketData';

const COLORS = ['#16a34a', '#0ea5e9', '#eab308', '#0d9488', '#f97316', '#6366f1', '#ec4899'];

export default function MarketAnalytics() {
  const [loading, setLoading] = useState(true);
  const [prices, setPrices] = useState<CommodityPrice[]>([]);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        setLoading(true);
        const live = await marketDataService.getCommodityPrices({ limit: 50 });
        if (active) setPrices(live);
      } catch (err) {
        console.error('Failed to load analytics:', err);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const analytics = useMemo(() => {
    const isLive = prices.some((p) => p.source !== 'fallback');
    const uniqueMandis = new Set(prices.map((p) => p.market).filter(Boolean)).size;
    const avgModal =
      prices.length > 0
        ? prices.reduce((s, p) => s + (Number(p.currentPrice) || 0), 0) / prices.length
        : 0;

    // Group by state for real share & average modal price
    const byState = new Map<string, { count: number; totalModal: number }>();
    for (const p of prices) {
      const st = p.state || 'Other';
      const cur = byState.get(st) ?? { count: 0, totalModal: 0 };
      cur.count += 1;
      cur.totalModal += Number(p.currentPrice) || 0;
      byState.set(st, cur);
    }

    const stateShare = Array.from(byState.entries())
      .map(([name, v]) => ({ name, value: v.count }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 7);

    const stateAvgPrice = Array.from(byState.entries())
      .map(([state, v]) => ({
        state: state.length > 14 ? `${state.slice(0, 14)}…` : state,
        fullState: state,
        avgModal: Math.round(v.totalModal / v.count),
      }))
      .sort((a, b) => b.avgModal - a.avgModal)
      .slice(0, 8);

    const topPriceChart = [...prices]
      .sort((a, b) => (Number(b.currentPrice) || 0) - (Number(a.currentPrice) || 0))
      .slice(0, 8)
      .map((p) => ({
        name: p.name.length > 14 ? `${p.name.slice(0, 14)}…` : p.name,
        fullName: p.name,
        min: Number(p.low24h) || 0,
        modal: Number(p.currentPrice) || 0,
        max: Number(p.high24h) || 0,
      }));

    const highest = [...prices].sort((a, b) => (Number(b.currentPrice) || 0) - (Number(a.currentPrice) || 0))[0];
    const lowest = [...prices]
      .filter((p) => Number(p.currentPrice) > 0)
      .sort((a, b) => (Number(a.currentPrice) || 0) - (Number(b.currentPrice) || 0))[0];
    const widestSpread = [...prices].sort(
      (a, b) =>
        (Number(b.high24h) - Number(b.low24h)) - (Number(a.high24h) - Number(a.low24h))
    )[0];

    return {
      isLive,
      uniqueMandis,
      stateCount: byState.size,
      avgModal,
      stateShare,
      stateAvgPrice,
      topPriceChart,
      highest,
      lowest,
      widestSpread,
    };
  }, [prices]);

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
          <h2 className="text-2xl font-bold text-gray-900">Market Analytics</h2>
          <p className="text-sm text-gray-600">
            Computed live from {prices.length} Agmarknet mandi records in INR (₹/quintal)
          </p>
        </div>
        <span
          className={`px-3 py-1 rounded-full text-xs font-semibold ${
            analytics.isLive ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'
          }`}
        >
          {analytics.isLive ? 'Live • Agmarknet' : 'Fallback Data'}
        </span>
      </div>

      {/* Real KPI Cards (INR, zero fake totals) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-gradient-to-br from-green-600 to-emerald-600 p-6 rounded-2xl text-white shadow-md"
        >
          <CurrencyRupeeIcon className="w-7 h-7 mb-3 opacity-90" />
          <div className="text-3xl font-bold mb-1">{formatINR(analytics.avgModal)}</div>
          <div className="text-sm text-green-100">Average Modal Price / quintal</div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.05 }}
          className="bg-gradient-to-br from-sky-600 to-blue-600 p-6 rounded-2xl text-white shadow-md"
        >
          <BuildingStorefrontIcon className="w-7 h-7 mb-3 opacity-90" />
          <div className="text-3xl font-bold mb-1">{analytics.uniqueMandis}</div>
          <div className="text-sm text-sky-100">
            Active Mandis across {analytics.stateCount} state{analytics.stateCount === 1 ? '' : 's'}
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="bg-gradient-to-br from-teal-600 to-cyan-600 p-6 rounded-2xl text-white shadow-md"
        >
          <ChartBarIcon className="w-7 h-7 mb-3 opacity-90" />
          <div className="text-3xl font-bold mb-1">{prices.length}</div>
          <div className="text-sm text-teal-100">Live Commodity Listings Analyzed</div>
        </motion.div>
      </div>

      {/* Min / Modal / Max + State Share */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Top Commodities: Price Range (₹/quintal)</h3>
          <div className="h-80 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics.topPriceChart} margin={{ top: 8, right: 12, left: 8, bottom: 24 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="name" stroke="#6b7280" fontSize={11} angle={-15} textAnchor="end" interval={0} height={50} />
                <YAxis stroke="#6b7280" fontSize={12} tickFormatter={(v) => `₹${v}`} />
                <Tooltip
                  formatter={(v: any) => formatINR(Number(v) || 0)}
                  labelFormatter={(_, payload) => payload?.[0]?.payload?.fullName || ''}
                />
                <Legend />
                <Bar dataKey="min" fill="#93c5fd" name="Min (₹)" radius={[4, 4, 0, 0]} />
                <Bar dataKey="modal" fill="#16a34a" name="Modal (₹)" radius={[4, 4, 0, 0]} />
                <Bar dataKey="max" fill="#0d9488" name="Max (₹)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Listings Distribution by State</h3>
          <div className="h-80 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={analytics.stateShare}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                  outerRadius={100}
                  dataKey="value"
                >
                  {analytics.stateShare.map((_, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(value: any) => [`${value} listings`, 'Count']} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Avg Modal Price by State (INR — no USD "$") */}
      <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Average Modal Price by State (₹/quintal)</h3>
        <div className="h-80 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={analytics.stateAvgPrice} margin={{ top: 8, right: 16, left: 8, bottom: 20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="state" stroke="#6b7280" fontSize={12} />
              <YAxis stroke="#6b7280" fontSize={12} tickFormatter={(v) => `₹${v}`} />
              <Tooltip
                formatter={(v: any) => [formatINR(Number(v) || 0), 'Avg Modal Price (₹/q)']}
                labelFormatter={(_, payload) => payload?.[0]?.payload?.fullState || ''}
              />
              <Legend />
              <Bar dataKey="avgModal" fill="#16a34a" name="Avg Modal Price (₹/q)" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Live Computed Highlights */}
      <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm space-y-3">
        <h3 className="text-lg font-semibold text-gray-900">Key Live Insights</h3>
        {analytics.highest ? (
          <div className="p-4 rounded-xl border-l-4 border-green-500 bg-green-50 flex items-center justify-between gap-3">
            <div>
              <p className="font-semibold text-gray-900">Highest Modal Price: {analytics.highest.name}</p>
              <p className="text-sm text-gray-600">{analytics.highest.market}, {analytics.highest.state}</p>
            </div>
            <span className="font-bold text-green-800 whitespace-nowrap">{formatINR(analytics.highest.currentPrice)}</span>
          </div>
        ) : null}
        {analytics.lowest ? (
          <div className="p-4 rounded-xl border-l-4 border-blue-500 bg-blue-50 flex items-center justify-between gap-3">
            <div>
              <p className="font-semibold text-gray-900">Lowest Modal Price: {analytics.lowest.name}</p>
              <p className="text-sm text-gray-600">{analytics.lowest.market}, {analytics.lowest.state}</p>
            </div>
            <span className="font-bold text-blue-800 whitespace-nowrap">{formatINR(analytics.lowest.currentPrice)}</span>
          </div>
        ) : null}
        {analytics.widestSpread ? (
          <div className="p-4 rounded-xl border-l-4 border-yellow-500 bg-yellow-50 flex items-center justify-between gap-3">
            <div>
              <p className="font-semibold text-gray-900">Widest Daily Price Spread: {analytics.widestSpread.name}</p>
              <p className="text-sm text-gray-600">
                {formatINR(analytics.widestSpread.low24h)} – {formatINR(analytics.widestSpread.high24h)} at {analytics.widestSpread.market}
              </p>
            </div>
            <span className="font-bold text-yellow-800 whitespace-nowrap">
              {formatINR(Math.max(0, analytics.widestSpread.high24h - analytics.widestSpread.low24h))}
            </span>
          </div>
        ) : null}
      </div>
    </div>
  );
}
