/**
 * Sveriges Radio API constants
 */

import { createRequire } from 'node:module';

const pkg = createRequire(import.meta.url)('../package.json') as { name: string; version: string };

export const SERVER_NAME = pkg.name;
export const SERVER_VERSION = pkg.version;

export const SR_API_BASE = 'https://api.sr.se/api/v2';
export const SR_API_DOCS = 'https://api.sr.se/api/documentation/v2/index.html';

/** Query parameters sent with every request (callers can override them). */
export const DEFAULT_PARAMS = {
  format: 'json',
  audioquality: 'hi',
  liveaudiotemplateid: 2, // MP3 stream (widest compatibility)
  ondemandaudiotemplateid: 1,
} as const;

export const ERROR_CODES = {
  NOT_FOUND: 'NOT_FOUND',
  GONE: 'GONE',
  INVALID_PARAMS: 'INVALID_PARAMS',
  API_ERROR: 'API_ERROR',
  RATE_LIMIT: 'RATE_LIMIT',
  NETWORK_ERROR: 'NETWORK_ERROR',
  TIMEOUT: 'TIMEOUT',
} as const;
