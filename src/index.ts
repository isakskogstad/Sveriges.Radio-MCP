#!/usr/bin/env node

/**
 * Sveriges Radio MCP server – stdio transport (local use)
 */

import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { createServer } from './server.js';

try {
  await createServer().connect(new StdioServerTransport());
  // stdout is reserved for the protocol; log to stderr
  console.error('Sveriges Radio MCP server running on stdio');
} catch (error) {
  console.error('Failed to start Sveriges Radio MCP server:', error);
  process.exit(1);
}
