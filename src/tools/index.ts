/**
 * Tool registry: all Sveriges Radio MCP tools
 */

import type { ToolDefinition } from '../lib/tool-utils.js';
import { channelTools } from './channels.js';
import { episodeTools } from './episodes.js';
import { miscTools } from './misc.js';
import { newsTools } from './news.js';
import { playlistTools } from './playlists.js';
import { programTools } from './programs.js';
import { scheduleTools } from './schedule.js';
import { trafficTools } from './traffic.js';

export const allTools: ToolDefinition[] = [
  ...channelTools,
  ...scheduleTools,
  ...programTools,
  ...episodeTools,
  ...playlistTools,
  ...newsTools,
  ...trafficTools,
  ...miscTools,
];
