/**
 * Agmarknet API Service
 * Fetches live mandi prices through the AgriSense backend proxy so API keys are
 * NEVER embedded in client bundles and browser CORS errors are eliminated.
 */

import { API_BASE_URL } from '../config/api';
import { CommodityPrice } from '../types/marketData';

export class AgmarknetService {
  /**
   * Fetch mandi prices via backend proxy (/api/v1/market/live-prices)
   */
  async fetchMandiPrices(options?: {
    limit?: number;
    offset?: number;
    filters?: Record<string, string>;
  }): Promise<CommodityPrice[]> {
    if (!API_BASE_URL) {
      throw new Error('Backend API URL is not configured (NEXT_PUBLIC_API_URL).');
    }

    const params = new URLSearchParams({
      limit: String(options?.limit || 50),
    });

    const state = options?.filters?.state || options?.filters?.State;
    const commodity = options?.filters?.commodity || options?.filters?.Commodity;
    if (state) params.set('state', state);
    if (commodity) params.set('commodity', commodity);

    const response = await fetch(`${API_BASE_URL}/api/v1/market/live-prices?${params.toString()}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      throw new Error(`Market proxy error: ${response.status} ${response.statusText}`);
    }

    const payload = await response.json();
    const data = payload?.data ?? payload;
    if (data?.available === false || !Array.isArray(data?.records)) {
      throw new Error(data?.reason || 'Live market data currently unavailable');
    }

    const nowIso = data?.fetchedAt || new Date().toISOString();
    return data.records.map((item: any, idx: number): CommodityPrice => {
      const name = String(item.commodity || item.name || 'Unknown');
      const modal = Number(item.modalPrice ?? item.currentPrice ?? item.maxPrice ?? item.minPrice ?? 0);
      const minP = Number(item.minPrice ?? modal);
      const maxP = Number(item.maxPrice ?? modal);
      return {
        id: String(item.id || `${name}-${idx}`),
        name,
        symbol: name.slice(0, 4).toUpperCase(),
        currentPrice: modal,
        change: 0,
        changePercent: 0,
        high24h: maxP,
        low24h: minP,
        volume: item.arrivalDate ? `Arrival ${item.arrivalDate}` : '—',
        category: String(item.variety || 'Mandi'),
        market: String(item.market || 'Unknown'),
        state: String(item.state || ''),
        lastUpdated: nowIso,
        source: 'agmarknet',
      };
    });
  }

  async fetchMarketYards(): Promise<string[]> {
    return [
      'Azadpur Mandi, Delhi',
      'Vashi APMC, Mumbai',
      'Koyambedu Market, Chennai',
      'Yeshwanthpur APMC, Bangalore',
      'Gaddiannaram Mandi, Hyderabad',
    ];
  }

  async fetchCommodityList(): Promise<string[]> {
    return [
      'Wheat',
      'Rice',
      'Maize',
      'Bajra',
      'Jowar',
      'Soybean',
      'Groundnut',
      'Mustard',
      'Cotton',
      'Sugarcane',
      'Potato',
      'Onion',
      'Tomato',
    ];
  }
}

export const agmarknetService = new AgmarknetService();
