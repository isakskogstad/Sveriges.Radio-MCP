/**
 * Sveriges Radio API client
 * Handles URL building, timeouts, retries, ETag caching and date normalisation.
 */

import { DEFAULT_PARAMS, SERVER_NAME, SERVER_VERSION, SR_API_BASE } from '../constants.js';
import { httpError, networkError } from './errors.js';

interface CacheEntry {
  data: unknown;
  etag: string | null;
  expiresAt: number;
}

export type RequestParams = Record<string, string | number | boolean | undefined>;

const TIMEOUT_MS = Number(process.env.SR_API_TIMEOUT_MS) || 10_000;
const MAX_RETRIES = 2;
const RETRY_STATUSES = new Set([429, 500, 502, 503, 504]);
const MAX_CACHE_ENTRIES = 300;
const DEFAULT_TTL_MS = 30_000;
const SR_DATE = /^\/Date\((-?\d+)(?:[+-]\d{4})?\)\/$/;

/**
 * The SR API serialises dates as "/Date(1796059913067+0100)/".
 * Convert them (recursively, in place) to ISO 8601 UTC strings.
 */
export function normalizeDates<T>(value: T): T {
  if (typeof value === 'string') {
    const match = SR_DATE.exec(value);
    return (match ? new Date(Number(match[1])).toISOString() : value) as T;
  }
  if (Array.isArray(value)) {
    for (let i = 0; i < value.length; i++) value[i] = normalizeDates(value[i]);
  } else if (value && typeof value === 'object') {
    const obj = value as Record<string, unknown>;
    for (const key of Object.keys(obj)) obj[key] = normalizeDates(obj[key]);
  }
  return value;
}

export class SRClient {
  private cache = new Map<string, CacheEntry>();

  buildURL(endpoint: string, params?: RequestParams): string {
    const url = new URL(`${SR_API_BASE}/${endpoint.replace(/^\/+/, '')}`);
    for (const [key, value] of Object.entries({ ...DEFAULT_PARAMS, ...params })) {
      if (value !== undefined && value !== null) url.searchParams.set(key, String(value));
    }
    return url.toString();
  }

  /** Fetch JSON from the SR API. Throws SRAPIError on failure. */
  async fetch<T = any>(endpoint: string, params?: RequestParams): Promise<T> {
    const url = this.buildURL(endpoint, params);
    const cached = this.cache.get(url);
    if (cached && Date.now() < cached.expiresAt) return cached.data as T;

    const headers: Record<string, string> = {
      Accept: 'application/json',
      'User-Agent': `${SERVER_NAME}/${SERVER_VERSION}`,
    };
    if (cached?.etag) headers['If-None-Match'] = cached.etag;

    let response: Response;
    try {
      response = await this.fetchWithRetries(url, headers);
    } catch (error) {
      throw networkError(error, url);
    }

    if (response.status === 304 && cached) {
      cached.expiresAt = this.expiry(response.headers);
      return cached.data as T;
    }
    if (!response.ok) {
      throw httpError(response.status, url, response.headers.get('retry-after'));
    }

    let data: T;
    try {
      data = normalizeDates((await response.json()) as T);
    } catch (error) {
      throw networkError(error, url);
    }

    this.cache.delete(url);
    this.cache.set(url, { data, etag: response.headers.get('etag'), expiresAt: this.expiry(response.headers) });
    if (this.cache.size > MAX_CACHE_ENTRIES) {
      this.cache.delete(this.cache.keys().next().value as string);
    }
    return data;
  }

  clearCache(): void {
    this.cache.clear();
  }

  private expiry(headers: Headers): number {
    const maxAge = /max-age=(\d+)/.exec(headers.get('cache-control') ?? '');
    return Date.now() + (maxAge ? Number(maxAge[1]) * 1000 : DEFAULT_TTL_MS);
  }

  private async fetchWithRetries(url: string, headers: Record<string, string>): Promise<Response> {
    for (let attempt = 0; ; attempt++) {
      try {
        const response = await fetch(url, { headers, signal: AbortSignal.timeout(TIMEOUT_MS) });
        if (!RETRY_STATUSES.has(response.status) || attempt >= MAX_RETRIES) return response;
      } catch (error) {
        if (attempt >= MAX_RETRIES) throw error;
      }
      await new Promise((resolve) => setTimeout(resolve, (attempt + 1) * 200));
    }
  }
}

export const srClient = new SRClient();
