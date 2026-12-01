/**
 * Error handling for Sveriges Radio API
 */

import { ERROR_CODES } from '../constants.js';

export type ErrorCode = (typeof ERROR_CODES)[keyof typeof ERROR_CODES];

export class SRAPIError extends Error {
  constructor(
    public code: ErrorCode,
    message: string,
    public details?: Record<string, unknown>
  ) {
    super(message);
    this.name = 'SRAPIError';
  }

  toJSON() {
    return {
      name: this.name,
      code: this.code,
      message: this.message,
      details: this.details,
    };
  }
}

/** Map a non-2xx HTTP response from the SR API to an SRAPIError. */
export function httpError(status: number, url: string, retryAfter?: string | null): SRAPIError {
  if (status === 404) {
    return new SRAPIError(ERROR_CODES.NOT_FOUND, 'Resursen hittades inte hos Sveriges Radio', { status, url });
  }
  if (status === 410) {
    return new SRAPIError(ERROR_CODES.GONE, 'Sveriges Radio har stängt av den här API-metoden', { status, url });
  }
  if (status === 429) {
    return new SRAPIError(ERROR_CODES.RATE_LIMIT, 'För många anrop till Sveriges Radios API', { status, retryAfter });
  }
  if (status >= 400 && status < 500) {
    return new SRAPIError(ERROR_CODES.INVALID_PARAMS, `Sveriges Radios API avvisade anropet (HTTP ${status})`, {
      status,
      url,
    });
  }
  return new SRAPIError(ERROR_CODES.API_ERROR, `Fel hos Sveriges Radios API (HTTP ${status})`, { status, url });
}

/** Map a thrown fetch error (network failure, timeout) to an SRAPIError. */
export function networkError(error: unknown, url: string): SRAPIError {
  if (error instanceof SRAPIError) return error;
  const err = error as { name?: string; message?: string };
  if (err?.name === 'AbortError' || err?.name === 'TimeoutError') {
    return new SRAPIError(ERROR_CODES.TIMEOUT, 'Sveriges Radios API svarade inte i tid', { url });
  }
  return new SRAPIError(ERROR_CODES.NETWORK_ERROR, 'Kunde inte nå Sveriges Radios API', {
    url,
    cause: err?.message,
  });
}

/** Normalise any error to a serialisable payload for MCP tool results. */
export function formatErrorPayload(error: unknown) {
  if (error instanceof SRAPIError) return error.toJSON();
  const err = error as { name?: string; message?: string };
  return {
    name: err?.name || 'Error',
    code: 'UNKNOWN',
    message: err?.message || 'Okänt fel',
  };
}
