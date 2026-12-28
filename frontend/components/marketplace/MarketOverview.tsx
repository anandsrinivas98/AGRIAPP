'use client';
import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { motion } from 'framer-motion';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';
import { marketDataService } from '@/lib/services/marketDataService';
import { formatINR } from '@/lib/utils/currencyFormatter';
import { CommodityPrice } from '@/lib/types/marketData';

const MarketOverview = React.memo(function MarketOverview() {
  const [prices, setPrices] = useState<CommodityPrice[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchMarketOverview = useCallback(async () => {
    setLoading(true);
    try {
      const live = await marketDataService.getCommodityPrices({ limit: 20 });
      setPrices(live);
    } catch (error) {
      console.error('Failed to fetch market overview:', error);
      setPrices([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchMarketOverview();
  }, [fetchMarketOverview]);

  const isLive = useMemo(() => prices.some((p) => p.source !== 'fallback'), [prices]);

  const topCommodities = useMemo(
    () =>
      [...prices]
        .sort((a, b) => (Number(b.currentPrice) || 0) - (Number(a.currentPrice) || 0))
        .slice(0, 4),
    [prices]
  );

  const chartData = useMemo(
    () =>
      [...prices]
        .sort((a, b) => (Number(b.currentPrice) || 0) - (Number(a.currentPrice) || 0))
        .slice(0, 8)
        .map((p) => ({
          name: p.name.length > 14 ? `${p.name.slice(0, 14)}…` : p.name,
          fullName: p.name,
          min: Number(p.low24h) || 0,
          modal: Number(p.currentPrice) || 0,
          max: Number(p.high24h) || 0,
        })),
    [prices]
  );

  const activeMandis = useMemo(
    () => new Set(prices.map((p) => p.market).filter(Boolean)).size,
    [prices]
  );

  const activeStates = useMemo(
    () => new Set(prices.map((p) => p.state).filter(Boolean)).size,
    [prices]
  );

  if (loading) {
    return (
      <div className="p-8 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600" />
      </div>
    );
  }

  return (
    <div className="p-8 space-y-8">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
        <div>
          <h2 className="text-3xl font-bold text-gray-900 mb-1">Market Overview</h2>
          <p className="text-sm text-gray-600">
            Daily mandi prices in INR per quintal {isLive ? 'from Agmarknet (data.gov.in)' : '(fallback sample)'}
          </p>
        </div>
        <span
          className={`px-3 py-1.5 rounded-full text-xs font-semibold ${
            isLive ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'
          }`}
        >
          {isLive ? 'Live • Agmarknet' : 'Fallback Data'}
        </span>
      </div>

      {/* Top 4 Highlight Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
        {topCommodities.map((item, index) => (
          <motion.div
            key={item.id || index}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.05 }}
            className="bg-gradient-to-br from-white to-gray-50 p-5 rounded-2xl border border-gray-200 shadow-sm hover:shadow-md transition-all"
          >
            <div className="flex items-start justify-between gap-2 mb-3">
              <h3 className="text-base font-bold text-gray-900 line-clamp-2">{item.name}</h3>
            </div>
            <div className="text-2xl font-bold text-gray-900 mb-1">
              {formatINR(Number(item.currentPrice) || 0)}
            </div>
            <div className="text-xs text-gray-600">
              {item.market}
              {item.state ? `, ${item.state}` : ''}
            </div>
            <div className="text-xs text-gray-500 pt-2 mt-2 border-t border-gray-100 flex justify-between">
              <span>Range</span>
              <span className="font-medium text-gray-800">
                {formatINR(Number(item.low24h) || 0)} – {formatINR(Number(item.high24h) || 0)}
              </span>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Live Bar Chart (replaces blank mock LineChart) */}
      <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-5">
          <h3 className="text-xl font-bold text-gray-900">Min / Modal / Max Mandi Prices (₹/quintal)</h3>
          <span className="text-xs text-gray-500 bg-gray-100 px-3 py-1 rounded-full">
            Top {chartData.length} commodities from live feed
          </span>
        </div>
        {chartData.length > 0 ? (
          <div className="h-80 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 8, right: 16, left: 8, bottom: 24 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="name" stroke="#6b7280" fontSize={11} angle={-15} textAnchor="end" interval={0} height={50} />
                <YAxis stroke="#6b7280" fontSize={12} tickFormatter={(v) => `₹${v}`} />
                <Tooltip
                  formatter={(value: any) => formatINR(Number(value) || 0)}
                  labelFormatter={(_, payload) => payload?.[0]?.payload?.fullName || ''}
                  contentStyle={{
                    backgroundColor: '#fff',
                    border: '1px solid #e5e7eb',
                    borderRadius: '12px',
                  }}
                />
                <Legend />
                <Bar dataKey="min" fill="#93c5fd" name="Min Price (₹)" radius={[4, 4, 0, 0]} />
                <Bar dataKey="modal" fill="#16a34a" name="Modal Price (₹)" radius={[4, 4, 0, 0]} />
                <Bar dataKey="max" fill="#0d9488" name="Max Price (₹)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <p className="text-sm text-gray-500 py-12 text-center">No live market records available yet.</p>
        )}
      </div>

      {/* Real Computed Summary Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm">
          <h3 className="text-xl font-bold text-gray-900 mb-4">Live Feed Summary</h3>
          <div className="space-y-3 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-gray-600">Data Source</span>
              <span className="font-semibold text-green-700">
                {isLive ? 'Agmarknet (data.gov.in)' : 'Offline fallback'}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-gray-600">Records Analyzed</span>
              <span className="font-semibold text-gray-900">{prices.length}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-gray-600">Active Mandis</span>
              <span className="font-semibold text-gray-900">
                {activeMandis} across {activeStates} state{activeStates === 1 ? '' : 's'}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-gray-600">Currency / Unit</span>
              <span className="font-semibold text-gray-900">INR (₹) / quintal</span>
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm">
          <h3 className="text-xl font-bold text-gray-900 mb-4">Highest Modal Prices</h3>
          <div className="space-y-2.5">
            {topCommodities.slice(0, 3).map((m) => (
              <div key={m.id || m.name} className="flex items-center justify-between p-3 bg-green-50 rounded-xl gap-3">
                <div className="min-w-0">
                  <span className="font-medium text-gray-900 block truncate text-sm">{m.name}</span>
                  <span className="text-xs text-gray-600">{m.market} • {m.volume}</span>
                </div>
                <span className="font-bold text-green-700 whitespace-nowrap text-sm">
                  {formatINR(Number(m.currentPrice) || 0)}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
});

export default MarketOverview;
