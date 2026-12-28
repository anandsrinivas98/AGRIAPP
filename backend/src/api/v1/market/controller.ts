import { Response } from 'express';
import axios from 'axios';
import { AuthRequest } from '../../../shared/types/auth';
import { ApiResponse } from '../../../shared/utils/ApiResponse';
import { config } from '../../../config';

interface CachedPrices {
  expiresAt: number;
  data: any;
}

const MAX_CACHE_ENTRIES = 100;
const priceCache = new Map<string, CachedPrices>();

function setBoundedCache(key: string, entry: CachedPrices) {
  if (priceCache.size >= MAX_CACHE_ENTRIES && !priceCache.has(key)) {
    const oldestKey = priceCache.keys().next().value;
    if (oldestKey) priceCache.delete(oldestKey);
  }
  priceCache.set(key, entry);
}

/**
 * Market Controller
 * Proxies live Agmarknet / OGD market prices server-side so API keys are NEVER bundled in mobile apps.
 * Strictly returns an honest `available: false` state instead of fabricated mock prices when unavailable.
 */
export class MarketController {
  getLivePrices = async (req: AuthRequest, res: Response): Promise<void> => {
    const state = typeof req.query.state === 'string' ? req.query.state.trim() : '';
    const commodity = typeof req.query.commodity === 'string' ? req.query.commodity.trim() : '';
    const limitRaw = typeof req.query.limit === 'string' ? parseInt(req.query.limit, 10) : 25;
    const limit = Number.isFinite(limitRaw) ? Math.min(Math.max(limitRaw, 1), 100) : 25;

    const apiKey = config.market.agmarknetApiKey || config.market.ogdApiKey;
    const fetchedAt = new Date().toISOString();

    if (!apiKey) {
      ApiResponse.success(
        res,
        {
          available: false,
          source: 'unavailable',
          reason: 'Live market API key is not configured on the server.',
          records: [],
          fetchedAt,
          fromCache: false,
        },
        'Live market data currently unavailable'
      );
      return;
    }

    const cacheKey = `${state.toLowerCase()}|${commodity.toLowerCase()}|${limit}`;
    const cached = priceCache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) {
      ApiResponse.success(res, { ...cached.data, fromCache: true });
      return;
    }

    try {
      const params: Record<string, string | number> = {
        'api-key': apiKey,
        format: 'json',
        limit,
      };
      if (state) params['filters[state]'] = state;
      if (commodity) params['filters[commodity]'] = commodity;

      const url = `${config.market.agmarknetBaseUrl.replace(/\/+$/, '')}/${config.market.agmarknetResourceId}`;
      const upstream = await axios.get(url, { params, timeout: 10_000 });
      const rawRecords: any[] = Array.isArray(upstream.data?.records) ? upstream.data.records : [];

      const records = rawRecords.map((item, idx) => ({
        id: `${item.market || 'mkt'}-${item.commodity || 'crop'}-${item.arrival_date || idx}-${idx}`,
        commodity: String(item.commodity ?? 'Unknown'),
        variety: item.variety ? String(item.variety) : undefined,
        market: String(item.market ?? 'Unknown'),
        district: item.district ? String(item.district) : undefined,
        state: String(item.state ?? ''),
        minPrice: item.min_price !== undefined ? Number(item.min_price) : undefined,
        maxPrice: item.max_price !== undefined ? Number(item.max_price) : undefined,
        modalPrice: Number(item.modal_price ?? 0),
        unit: 'INR/quintal',
        arrivalDate: String(item.arrival_date ?? fetchedAt),
        source: 'agmarknet' as const,
      }));

      const payload = {
        available: true,
        source: 'agmarknet' as const,
        records,
        fetchedAt,
        fromCache: false,
      };

      setBoundedCache(cacheKey, {
        expiresAt: Date.now() + config.market.cacheTtlSeconds * 1000,
        data: payload,
      });

      ApiResponse.success(res, payload, 'Live mandi prices retrieved');
    } catch {
      ApiResponse.success(
        res,
        {
          available: false,
          source: 'unavailable',
          reason: 'Unable to reach live Agmarknet market data service right now.',
          records: [],
          fetchedAt,
          fromCache: false,
        },
        'Live market data currently unavailable'
      );
    }
  };

  getCropPrices = async (req: AuthRequest, res: Response): Promise<void> => {
    return this.getLivePrices(req, res);
  };

  getWeatherData = async (_req: AuthRequest, res: Response): Promise<void> => {
    ApiResponse.error(res, 'Use /api/weather?lat=<lat>&lng=<lng> for verified Open-Meteo weather data', 501);
  };

  getLabourAlerts = async (_req: AuthRequest, res: Response): Promise<void> => {
    ApiResponse.error(res, 'Use /api/labour-scheduling/alerts for authenticated labour alerts', 501);
  };

  createLabourAlert = async (_req: AuthRequest, res: Response): Promise<void> => {
    ApiResponse.error(res, 'Use /api/labour-scheduling/tasks for authenticated labour scheduling', 501);
  };
}
