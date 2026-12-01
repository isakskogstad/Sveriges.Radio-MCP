# Sveriges Radio MCP

[![CI](https://github.com/isakskogstad/Sveriges.Radio-MCP/actions/workflows/ci.yml/badge.svg)](https://github.com/isakskogstad/Sveriges.Radio-MCP/actions/workflows/ci.yml)
[![MCP protocol](https://img.shields.io/badge/MCP-2025--11--25-green)](https://modelcontextprotocol.io)
[![Node.js 22+](https://img.shields.io/badge/Node.js-%E2%89%A5%2022-brightgreen)](https://nodejs.org)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

[Svenska](README.md)

An MCP server for [Sveriges Radio's open API](https://api.sr.se/api/documentation/v2/index.html) (Swedish public radio). Connect it to your AI assistant and ask about programs, podcasts, live broadcasts, schedules, playlists, news and traffic. No API key required.

The SR API is no longer actively developed by Sveriges Radio but is still in operation. Tool descriptions and most data are in Swedish.

## Fastest: connect to the public server

If you do not want to install anything, there is a public instance:

```text
https://sveriges-radio-mcp.onrender.com/mcp
```

No login or key is needed.

- **Claude Code:** `claude mcp add --transport http --scope user sveriges-radio https://sveriges-radio-mcp.onrender.com/mcp`
- **Codex:** `codex mcp add sveriges-radio --url https://sveriges-radio-mcp.onrender.com/mcp`
- **Claude (web and desktop):** add a custom connector in the connector settings and paste the address.
- **ChatGPT:** add a custom connector/app in settings (requires developer mode), without authentication.

The server runs on a free plan and **sleeps after 15 minutes without traffic**; the first request after that can take up to a minute. It is limited to 60 requests per minute and IP address and comes with no guarantees. For heavy use, the local installation below is faster and more reliable.

## Before you start (local installation)

You need **Node.js 22 or later**. Check with `node --version`; if it is older or missing, install the current LTS from [nodejs.org](https://nodejs.org).

The server runs locally and is started by your AI client. No account or API key is needed, and every tool is read-only.

## Getting started with Claude Code

**Step 1 – Add the server** (in your terminal, not inside a Claude Code session):

```bash
claude mcp add --scope user sveriges-radio -- npx -y github:isakskogstad/Sveriges.Radio-MCP
```

`--scope user` makes the server available in all your projects, `sveriges-radio` is the name you give it, and everything after `--` is the command that starts it.

**Step 2 – Check the connection:**

```bash
claude mcp list
```

You should see `sveriges-radio` with the status `✔ Connected`. The first check can take a few seconds while the server is downloaded and built.

**Step 3 – Ask a question.** Start `claude` and type, for example, _"What is on P1 right now?"_. Approve the tool call when asked. Type `/mcp` in the session to see the server's status and tools.

More in Claude Code:

- **Prompts:** six ready-made workflows, for example `/mcp__sveriges-radio__news-briefing` or `/mcp__sveriges-radio__whats-on-now P3`.
- **Resources:** type `@` to attach reference data, for example `@sveriges-radio:sr://channels/all`.
- **Scopes:** `--scope local` (default: you, current project), `--scope user` (you, all projects), `--scope project` (everyone in the project; writes `.mcp.json`, which can be committed and which teammates are asked to approve).
- **Manage:** `claude mcp get sveriges-radio`, `claude mcp remove sveriges-radio`.

## Getting started with Codex

The Codex CLI, IDE extension and desktop app share the same MCP configuration, so you only add the server once.

**Step 1 – Add the server:**

```bash
codex mcp add sveriges-radio -- npx -y github:isakskogstad/Sveriges.Radio-MCP
```

**Step 2 – Check that it is listed:**

```bash
codex mcp list
```

You should see `sveriges-radio` with the status `enabled`.

**Step 3 – Ask a question.** Start `codex` and type, for example, _"Which song is playing on P3 right now?"_. Type `/mcp` to see active MCP servers.

The command in step 1 writes to `~/.codex/config.toml`. You can also edit that file yourself:

```toml
[mcp_servers.sveriges-radio]
command = "npx"
args = ["-y", "github:isakskogstad/Sveriges.Radio-MCP"]
startup_timeout_sec = 30
```

`startup_timeout_sec` is optional but recommended: Codex otherwise waits only 10 seconds for a server to start, and the very first start (download and build) can take longer on a slow connection. For a single project, put the same block in `.codex/config.toml` in a trusted project.

In the desktop app (Settings → MCP servers → Add server) or the IDE extension (gear menu → MCP servers → Add server), choose **STDIO** and enter the command `npx` with the arguments `-y` and `github:isakskogstad/Sveriges.Radio-MCP`.

Manage: `codex mcp get sveriges-radio`, `codex mcp remove sveriges-radio`.

## Other clients

Any MCP client that can launch a local stdio server works. For Claude Desktop (`claude_desktop_config.json`) and Cursor (`~/.cursor/mcp.json`):

```json
{
  "mcpServers": {
    "sveriges-radio": {
      "command": "npx",
      "args": ["-y", "github:isakskogstad/Sveriges.Radio-MCP"]
    }
  }
}
```

VS Code uses the same command in `.vscode/mcp.json`, under the key `servers` instead of `mcpServers`.

To build from source instead of using npx:

```bash
git clone https://github.com/isakskogstad/Sveriges.Radio-MCP.git
cd Sveriges.Radio-MCP
npm install
npm run build
```

Then use the command `node` with the argument `/absolute/path/to/Sveriges.Radio-MCP/dist/index.js`.

## Troubleshooting

| Problem                                        | Solution                                                                                                                                                                 |
| ---------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `npx: command not found` or server won't start | Node.js is missing or too old. Run `node --version` and install version 22 or later.                                                                                     |
| The server does not start in time on first use | Run `npx -y github:isakskogstad/Sveriges.Radio-MCP` once in a terminal. When `Sveriges Radio MCP server running on stdio` appears, press Ctrl+C and restart your client. |
| Codex: server missing from `/mcp`              | Set `startup_timeout_sec = 30` in `~/.codex/config.toml` and restart Codex.                                                                                              |
| Claude Code: `✘ Failed to connect`             | Run `claude mcp get sveriges-radio` for details. The startup wait can be raised with the `MCP_TIMEOUT` environment variable (milliseconds).                              |
| Claude Code: server missing in another project | It was added with the `local` scope. Remove it and add it again with `--scope user`.                                                                                     |
| Responses with code `GONE` or `NOT_FOUND`      | Sveriges Radio has shut down an API method, or the ID does not exist. Check the ID with `search_programs` or `list_channels`.                                            |
| You want the latest version                    | npx may reuse a cached copy. Delete the `_npx` folder in the npm cache (path shown by `npm config get cache`) and restart your client.                                   |

Inspect the server on its own with MCP Inspector:

```bash
npx @modelcontextprotocol/inspector npx -y github:isakskogstad/Sveriges.Radio-MCP
```

## Tools

30 read-only tools, 4 resources and 6 prompts.

| Area     | Tools                                                                                                                                            |
| -------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| Channels | `list_channels`, `get_channel_rightnow`, `get_all_rightnow`, `get_channel_schedule`                                                              |
| Programs | `search_programs`, `get_program`, `list_program_categories`, `list_broadcasts`, `list_podfiles`, `get_podfile`                                   |
| Episodes | `list_episodes`, `search_episodes`, `get_episode`, `get_episodes_batch`, `get_latest_episode`, `get_episode_group`                               |
| Music    | `get_playlist_rightnow`, `get_channel_playlist`, `get_program_playlist`, `get_episode_playlist`                                                  |
| News     | `list_news_programs`, `get_latest_news_episodes`                                                                                                 |
| Traffic  | `get_traffic_messages`, `get_traffic_areas`                                                                                                      |
| Other    | `search_all`, `get_recently_published`, `get_top_stories`, `list_extra_broadcasts`, `list_live_audio_templates`, `list_ondemand_audio_templates` |

**Resources:** `sr://api/info`, `sr://channels/all`, `sr://categories/programs`, `sr://audio/quality-guide`. The channel and category lists are fetched live so IDs are always correct.

**Prompts:** `find-podcast`, `whats-on-now`, `whats-playing-now`, `traffic-nearby`, `news-briefing`, `explore-schedule`.

### Good to know

- **Timestamps** are returned as ISO 8601 in UTC.
- **Episode search:** Sveriges Radio has shut down its global episode search. `search_episodes` therefore searches titles and descriptions within one program at a time (the 500 most recent episodes by default).
- **Program search:** the API's own filter only matches exactly, so `search_programs` fetches the full program list and ranks matches locally.
- **Compact responses:** image URLs and similar side fields are stripped to save context. Set `SR_FULL_RESPONSES=true` to get the API's full responses.
- **Caching:** responses are cached in memory according to the API's own cache lifetimes (10 seconds to 10 minutes).

### Environment variables

Set them when adding the server, for example `claude mcp add --scope user -e SR_FULL_RESPONSES=true sveriges-radio -- npx …` or `codex mcp add sveriges-radio --env SR_FULL_RESPONSES=true -- npx …`.

| Variable                | Default     | Description                                                                           |
| ----------------------- | ----------- | ------------------------------------------------------------------------------------- |
| `SR_API_TIMEOUT_MS`     | `10000`     | Timeout per SR API request (ms)                                                       |
| `SR_FULL_RESPONSES`     | `false`     | `true` keeps image URLs etc. in responses                                             |
| `PORT`                  | `3000`      | HTTP mode only: port                                                                  |
| `HOST`                  | `127.0.0.1` | HTTP mode only: interface (`0.0.0.0` when deploying)                                  |
| `MCP_AUTH_TOKEN`        | –           | HTTP mode only: require `Authorization: Bearer <token>`                               |
| `ALLOWED_HOSTS`         | –           | HTTP mode only: accepted `Host` headers, comma-separated                              |
| `RATE_LIMIT_PER_MINUTE` | `0`         | HTTP mode only: max MCP requests per IP and minute (`0` = unlimited)                  |
| `TRUST_PROXY`           | `0`         | HTTP mode only: number of reverse proxies in front of the server (`1` on e.g. Render) |

## Self-hosting over HTTP

To reach the server from several machines or from a web-based client, run it as an HTTP service (Streamable HTTP, stateless). You can also host your own instance instead of using the public one.

```bash
npm install
npm run build
MCP_AUTH_TOKEN=choose-a-long-secret npm run start:http
```

- MCP endpoint: `POST http://localhost:3000/mcp`
- Health check: `GET http://localhost:3000/health`

When deploying to a cloud host (Railway, Render, Fly.io, …), use `npm run build` as the build command and `npm run start:http` as the start command, and set `HOST=0.0.0.0` and `MCP_AUTH_TOKEN`. Then connect your client to `https://your-domain/mcp`:

```bash
# Claude Code
claude mcp add --transport http sveriges-radio https://your-domain/mcp --header "Authorization: Bearer choose-a-long-secret"

# Codex (reads the secret from the environment variable SR_MCP_TOKEN)
codex mcp add sveriges-radio --url https://your-domain/mcp --bearer-token-env-var SR_MCP_TOKEN
```

Without `MCP_AUTH_TOKEN` the server is open to anyone who can reach it. It only exposes public data, but a secret protects your instance from abuse.

### Deploy to Render (free plan)

The repository includes a [`render.yaml`](render.yaml) blueprint:

[![Deploy to Render](https://render.com/images/deploy-to-render-button.svg)](https://render.com/deploy?repo=https://github.com/isakskogstad/Sveriges.Radio-MCP)

The service is created on the free plan in Frankfurt and gets an address such as `https://sveriges-radio-mcp.onrender.com`; the MCP endpoint is that address followed by `/mcp`. The instance is open without login (required for web clients such as Claude and ChatGPT to connect without OAuth) but limited to 60 requests per minute and IP address. On the free plan the service sleeps after 15 minutes without traffic, and the first request after that takes about a minute.

Web clients cannot launch local programs, so they need an HTTP address like this one. In Claude (claude.ai and Claude Desktop), add a custom connector in the connector settings; in ChatGPT, add the server as a custom connector/app in settings (requires developer mode), without authentication.

## Development

```bash
npm run dev          # stdio server with tsx
npm run dev:http     # HTTP server with tsx
npm run typecheck    # type check
npm test             # unit tests (mocked API)
npm run smoke        # calls every tool against the real SR API (requires npm run build)
```

```
src/
  index.ts        stdio entry point
  http.ts         HTTP entry point (Streamable HTTP)
  server.ts       registers tools, resources and prompts
  tools/          tools, one area per file
  resources/      resources
  prompts/        prompts
  lib/            API client, search ranking, error handling
```

A scheduled GitHub Actions job runs `npm run smoke` weekly to detect when Sveriges Radio changes or shuts down API methods.

## What's new in version 2

Every tool has been verified against the live SR API: program search now covers all programs, episode search works again (within one program), channel and category lists are fetched live, and installation is a single command. See the [changelog](CHANGELOG.md) for the full list, including breaking changes.

## License

[MIT](LICENSE) © Isak Skogstad. This project is independent of Sveriges Radio. Data and audio belong to Sveriges Radio and are subject to the [API terms](https://www.sverigesradio.se/artikel/api-villkor).

- [SR API documentation](https://api.sr.se/api/documentation/v2/index.html)
- [Model Context Protocol](https://modelcontextprotocol.io)
- [Changelog](CHANGELOG.md)
