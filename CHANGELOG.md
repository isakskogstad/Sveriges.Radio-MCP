# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added

- Public instance at `https://sveriges-radio-mcp.onrender.com/mcp`, documented in the README for Claude Code, Codex, Claude and ChatGPT.
- HTTP server: MCP requests are also accepted on the root path, so the bare server address works as a connector URL.
- `render.yaml` blueprint and a "Deploy to Render" button for running a public instance on Render's free plan.
- HTTP server: optional per-IP rate limiting (`RATE_LIMIT_PER_MINUTE`), `TRUST_PROXY` for running behind a reverse proxy, and an informational `GET /` response.

## [2.0.0] - 2026-12-01

A full overhaul to make the server correct and current. Every tool is verified against the live SR API.

### Breaking changes

- **Node.js 22 or later** is required.
- **`search_episodes` now searches within one program** and requires `programId`. Sveriges Radio has shut down the global episode search endpoint (`episodes/search` returns HTTP 410).
- **Removed `get_program_schedule` and `get_program_broadcasts`.** The API no longer returns anything for schedules filtered by program. Use `get_channel_schedule`.
- **`get_channel_rightnow` requires `channelId`**; use `get_all_rightnow` for all channels. `get_all_rightnow` returns the current and next program per channel and skips channels that are off air.
- **`get_episodes_batch` takes an array of numbers** (`episodeIds: [1, 2]`) instead of a comma-separated string.
- **`search_all` searches programs and channels** (episode search is no longer available globally). `searchIn` is removed.
- **Removed the `format` parameter** from all tools. Responses are always JSON; asking for XML made the tools fail.
- **Timestamps are ISO 8601 (UTC)** instead of the API's `/Date(1796059913067+0100)/` format.
- **Responses are compact**: image URLs and similar side fields are stripped. Set `SR_FULL_RESPONSES=true` to keep them.
- **HTTP server replaced.** The two previous HTTP implementations (including the legacy SSE endpoint, sessions, rate limiting and the README landing page) are replaced by one stateless Streamable HTTP server: `npm run start:http`, endpoint `POST /mcp`. `npm start` now starts the stdio server.
- The binary is renamed from `sr-mcp` to `sverigesradio-mcp`.

### Fixed

- `search_programs` only searched the first 200 of roughly 490 programs. It now searches all programs, matches descriptions as well as names, and supports paging through results.
- `list_live_audio_templates` and `list_ondemand_audio_templates` always returned empty lists (wrong response key).
- The `sr://channels/all` and `sr://categories/programs` resources contained incorrect, hard-coded IDs. They are now fetched live from the API.
- The `sr://audio/quality-guide` resource contained invented bitrates and file sizes. It now only describes what the API provides.
- Server instructions pointed to the wrong program ID for Ekot.
- `list_channels` could only filter on two of the five channel types.
- `list_channels`, `get_channel_schedule`, `list_program_categories` and `get_traffic_areas` silently returned only the first 10 items. They now return complete lists by default.
- Prompts crashed when a required argument was missing; arguments are now validated.
- API requests were built against the wrong base path, and errors such as HTTP 410 were reported as "Unknown error". Errors now have clear codes (`NOT_FOUND`, `GONE`, `TIMEOUT`, `NETWORK_ERROR`, …).
- Stale cached data was returned silently when the API failed.
- `get_channel_schedule` used the UTC date as "today" instead of the Swedish date.
- Version numbers were inconsistent across the code base; the version is now read from `package.json`.

### Changed

- Rebuilt on the current MCP SDK (`McpServer`, protocol 2025-11-25). Tool input schemas are generated from the Zod schemas instead of being maintained by hand in two places.
- All tools declare titles and read-only annotations.
- Can be installed without cloning: `npx -y github:isakskogstad/Sveriges.Radio-MCP`.
- README rewritten as step-by-step guides for Claude Code and Codex (add, verify, first question, scopes, config files), with a troubleshooting section and a summary of what is new. Commands verified against Claude Code 2.1 and Codex CLI 0.172.
- Dependencies updated (MCP SDK 1.32, Zod 4, Express 5.3, TypeScript 7, Vitest 5); `cors`, `dotenv` and `marked` removed. `npm audit` reports no vulnerabilities.
- `server.json` follows the current MCP Registry schema.

### Added

- `LICENSE` file (MIT).
- `npm run smoke`: a live test of every tool, resource and prompt against the real SR API, also run weekly in CI to detect API changes.
- Unit tests for the API client, search ranking and the MCP server (in-memory client).
- Optional bearer-token authentication (`MCP_AUTH_TOKEN`) and DNS rebinding protection for the HTTP server.
- Dependabot configuration for npm and GitHub Actions.

### Removed

- Stale planning documents (`dev/`), the unused `.dockerignore`, and the unused TypeScript API type definitions.

## [1.2.0] - 2025-12-02

### Fixed

#### 🐛 Critical Bug: `get_playlist_rightnow` Now Works!

- **Root cause**: SR API returns data inside a `playlist` object, but code was reading from root level
- **Before**: Always returned `null` for currentSong, previousSong, nextSong, and channel
- **After**: Correctly parses `response.playlist.song`, `response.playlist.previoussong`, etc.
- Added new `SRPlaylistRightNowResponse` TypeScript interface

#### 🔍 Improved: `search_programs` Returns Relevant Results

- **Root cause**: SR API's `filter` parameter doesn't work correctly for text search
- **Before**: Searching "P3 Dokumentär" returned unrelated programs like "Nyheter P4 Jämtland"
- **After**: Client-side relevance ranking ensures correct results
- **Solution implemented**:
  - Fetches 200 programs per request when searching
  - Scores programs by relevance (exact match > starts with > contains)
  - Sorts results by relevance score
  - Returns `searchInfo` metadata explaining the search method
- **Example**: Searching "P3 Dokumentär" now returns "P3 Dokumentär" as first result!

### Changed

- Updated tool description for `search_programs` with helpful tips
- Added `searchInfo` field to search results for transparency

## [1.1.0] - 2025-11-20

### Added - Modern MCP Server Implementation

#### 🚀 Modern Transport Layer

- **StreamableHTTP Transport** - Added support for 2025-03-26 MCP specification
  - Single `/mcp` endpoint for POST (requests), GET (SSE stream), DELETE (cleanup)
  - Modern clients (Claude web, etc.) now fully supported
  - Backward compatible with legacy SSE transport via `/sse` endpoint
  - Dual transport support in same server instance

#### 🔐 Session Management

- **Stateful Conversations** - Full session management implementation
  - Sessions tracked via `Mcp-Session-Id` header
  - Automatic session creation on initialize
  - Session reuse for subsequent requests
  - Automatic cleanup on session close
  - In-memory storage using JavaScript Map for fast lookups
  - Health endpoint reports active sessions

#### 📚 Enhanced LLM Instructions

- **Comprehensive Server Instructions** - Built-in guidance for LLMs
  - Categorized tool descriptions (Program & Poddar, Avsnitt, Tablå, etc.)
  - Usage tips and best practices
  - Example usage patterns
  - Resource and Prompt references
  - Applied to both stdio and HTTP transports

#### ⚠️ JSON-RPC Error Handling

- **Standardized Error Codes** - Following JSON-RPC 2.0 specification
  - `-32000`: Missing Bearer token
  - `-32001`: Invalid or expired token
  - `-32003`: Session errors (missing/invalid session ID)
  - `-32603`: Internal server errors
  - Proper `WWW-Authenticate` header on 401 responses
  - Error responses include request ID for correlation

#### 🔍 Enhanced Health Endpoint

- **Detailed Server Status** - Extended health check response
  - Service name and version
  - Transport type information
  - Tool, resource, and prompt counts
  - Authentication status
  - Active session counts (modern and legacy)

### Changed

- **HTTP Server** - Complete rewrite with modern architecture
  - Replaced simple SSE-only implementation with dual transport support
  - Added CORS headers for cross-origin requests
  - Improved logging with session tracking
  - Better error handling throughout request lifecycle

### Technical Details

#### Architecture Improvements

Following MCP best practices from official documentation:

- Tool definitions include clear descriptions and input schemas
- Session management prevents memory leaks with automatic cleanup
- Transport abstraction supports multiple client types
- Error handling provides meaningful feedback to clients

#### File Changes

- `src/streamable-http-server.ts` - Complete rewrite with StreamableHTTP support
- `src/index.ts` - Added enhanced instructions
- `README.md` - Comprehensive documentation updates
- `CHANGELOG.md` - This file

#### Testing

All changes tested with:

- Health endpoint verification
- Initialize request with session creation
- Tools listing with session reuse
- Proper session ID propagation
- All 26 tools remain functional

## [1.0.0] - 2025-11-19

### Initial Release

- 26 MCP tools covering Sveriges Radio API
- 4 resources with reference data
- 6 prompts for common workflows
- Bearer token authentication
- ETag-based caching
- TypeScript with full type safety
- SSE transport for remote connections
