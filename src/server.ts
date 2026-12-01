/**
 * Sveriges Radio MCP server definition (transport independent)
 */

import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { SERVER_NAME, SERVER_VERSION } from './constants.js';
import { FULL_RESPONSES, compact } from './lib/compact.js';
import { formatErrorPayload } from './lib/errors.js';
import { allPrompts } from './prompts/index.js';
import { allResources } from './resources/index.js';
import { allTools } from './tools/index.js';

const INSTRUCTIONS = `MCP-server för Sveriges Radios öppna API: kanaler, tablåer, program, poddar, avsnitt, låtlistor, nyheter och trafik. Ingen autentisering krävs.

Arbetsgång:
- De flesta verktyg behöver ett kanal-ID eller program-ID. Hämta kanal-ID med list_channels och program-ID med search_programs (eller list_news_programs för nyhetsprogram). Gissa aldrig ID:n.
- Vanliga kanal-ID: P1 = 132, P2 = 163, P3 = 164. P4 finns bara som lokala kanaler (t.ex. P4 Stockholm) – slå upp ID med list_channels.
- Just nu: get_all_rightnow (alla kanaler), get_channel_rightnow (en kanal), get_playlist_rightnow (aktuell låt).
- Avsnitt: search_programs → list_episodes eller search_episodes (söker inom ett program) → get_episode för ljudlänkar.
- Nyheter: get_latest_news_episodes. Trafik: get_traffic_areas → get_traffic_messages.

Bra att veta:
- Alla tidsstämplar är ISO 8601 i UTC. Räkna om till svensk tid (Europe/Stockholm) när du presenterar tider.
- Listor är paginerade med page och size (default 10, max 100) om inget annat anges i verktygets beskrivning.
- Bildlänkar och andra sidofält är bortrensade ur svaren för att hålla dem korta.
- Vid fel returneras ett objekt med code och message, t.ex. NOT_FOUND när ett ID inte finns.`;

export function createServer(): McpServer {
  const server = new McpServer(
    { name: SERVER_NAME, title: 'Sveriges Radio', version: SERVER_VERSION },
    { instructions: INSTRUCTIONS }
  );

  for (const tool of allTools) {
    server.registerTool(
      tool.name,
      {
        title: tool.title,
        description: tool.description,
        inputSchema: tool.schema.shape,
        annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: true },
      },
      async (args: unknown) => {
        try {
          const result = await tool.handler(args);
          return { content: [{ type: 'text' as const, text: JSON.stringify(FULL_RESPONSES ? result : compact(result)) }] };
        } catch (error) {
          return {
            content: [{ type: 'text' as const, text: JSON.stringify(formatErrorPayload(error)) }],
            isError: true,
          };
        }
      }
    );
  }

  for (const resource of allResources) {
    server.registerResource(
      resource.name,
      resource.uri,
      { title: resource.title, description: resource.description, mimeType: 'application/json' },
      async (uri) => ({
        contents: [
          { uri: uri.href, mimeType: 'application/json', text: JSON.stringify(await resource.read(), null, 2) },
        ],
      })
    );
  }

  for (const prompt of allPrompts) {
    server.registerPrompt(
      prompt.name,
      { title: prompt.title, description: prompt.description, argsSchema: prompt.argsSchema },
      (args) => ({
        messages: [{ role: 'user' as const, content: { type: 'text' as const, text: prompt.build(args) } }],
      })
    );
  }

  return server;
}
