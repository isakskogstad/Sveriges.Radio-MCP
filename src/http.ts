#!/usr/bin/env node

/**
 * Sveriges Radio MCP server – Streamable HTTP transport (self-hosting)
 *
 * Stateless: every request gets its own server instance, so the service can be
 * scaled horizontally and restarted freely.
 *
 * Environment:
 *   PORT            Port to listen on (default: 3000)
 *   HOST            Interface to bind (default: 127.0.0.1; use 0.0.0.0 when deploying)
 *   MCP_AUTH_TOKEN  If set, requests must send "Authorization: Bearer <token>"
 *   ALLOWED_HOSTS   Comma-separated Host headers to accept (DNS rebinding protection)
 *   RATE_LIMIT_PER_MINUTE  Max MCP requests per client IP and minute (default: 0 = unlimited)
 *   TRUST_PROXY     Number of reverse proxies in front of the server (default: 0)
 */

import { createHash, timingSafeEqual } from 'node:crypto';
import { createMcpExpressApp } from '@modelcontextprotocol/sdk/server/express.js';
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import type { NextFunction, Request, Response } from 'express';
import { rateLimit } from 'express-rate-limit';
import { SERVER_NAME, SERVER_VERSION } from './constants.js';
import { createServer } from './server.js';

const PORT = Number(process.env.PORT) || 3000;
const HOST = process.env.HOST || '127.0.0.1';
const AUTH_TOKEN = process.env.MCP_AUTH_TOKEN;
const ALLOWED_HOSTS = process.env.ALLOWED_HOSTS?.split(',')
  .map((host) => host.trim())
  .filter(Boolean);

const RATE_LIMIT_PER_MINUTE = Number(process.env.RATE_LIMIT_PER_MINUTE) || 0;
const TRUST_PROXY = Number(process.env.TRUST_PROXY) || 0;

const app = createMcpExpressApp({ host: HOST, allowedHosts: ALLOWED_HOSTS });
// Needed behind a reverse proxy so rate limiting sees the real client IP
if (TRUST_PROXY) app.set('trust proxy', TRUST_PROXY);

const jsonRpcError = (res: Response, status: number, message: string) =>
  res.status(status).json({ jsonrpc: '2.0', error: { code: -32000, message }, id: null });

const digest = (value: string) => createHash('sha256').update(value).digest();

function requireAuth(req: Request, res: Response, next: NextFunction) {
  if (!AUTH_TOKEN) return next();
  const token = /^Bearer\s+(.+)$/i.exec(req.headers.authorization ?? '')?.[1] ?? '';
  if (!timingSafeEqual(digest(token), digest(AUTH_TOKEN))) {
    res.setHeader('WWW-Authenticate', 'Bearer');
    return jsonRpcError(res, 401, 'Unauthorized: missing or invalid bearer token');
  }
  next();
}

const limiter = RATE_LIMIT_PER_MINUTE
  ? rateLimit({
      windowMs: 60_000,
      limit: RATE_LIMIT_PER_MINUTE,
      standardHeaders: 'draft-7',
      legacyHeaders: false,
      handler: (_req, res) => void jsonRpcError(res, 429, 'Too many requests, try again in a minute'),
    })
  : (_req: Request, _res: Response, next: NextFunction) => next();

app.get('/', (_req, res) => {
  res.json({
    name: SERVER_NAME,
    version: SERVER_VERSION,
    description: "MCP server for Sveriges Radio's open API. Connect an MCP client to the /mcp endpoint.",
    mcpEndpoint: '/mcp',
    documentation: 'https://github.com/isakskogstad/Sveriges.Radio-MCP',
  });
});

app.get('/health', (_req, res) => {
  res.json({ status: 'ok', name: SERVER_NAME, version: SERVER_VERSION });
});

// Also accept MCP requests on the root path, for clients configured with the bare server address
app.post(['/mcp', '/'], limiter, requireAuth, async (req, res) => {
  const server = createServer();
  const transport = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined });
  res.on('close', () => {
    void transport.close();
    void server.close();
  });
  try {
    await server.connect(transport);
    await transport.handleRequest(req, res, req.body);
  } catch (error) {
    console.error('Error handling MCP request:', error);
    if (!res.headersSent) jsonRpcError(res, 500, 'Internal server error');
  }
});

// Stateless mode has no server-initiated streams or sessions to terminate
app.all('/mcp', (_req, res) => {
  res.setHeader('Allow', 'POST');
  jsonRpcError(res, 405, 'Method not allowed');
});

app.listen(PORT, HOST, () => {
  console.error(`Sveriges Radio MCP server v${SERVER_VERSION} listening on http://${HOST}:${PORT}/mcp`);
  console.error(`Auth: ${AUTH_TOKEN ? 'bearer token required' : 'disabled'}`);
  console.error(`Rate limit: ${RATE_LIMIT_PER_MINUTE ? `${RATE_LIMIT_PER_MINUTE} requests/minute per IP` : 'disabled'}`);
});
