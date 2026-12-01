/**
 * Schedule tools: channel schedule (tablå)
 */

import { z } from 'zod';
import { srClient } from '../lib/sr-client.js';
import { channelId, date, defineTool, page, size, todayInSweden } from '../lib/tool-utils.js';

export const scheduleTools = [
  defineTool({
    name: 'get_channel_schedule',
    title: 'Hämta tablå för en kanal',
    description:
      'Hämta tablån för en kanal ett visst dygn, i kronologisk ordning med start- och sluttider (UTC). Returnerar hela dygnet om inte page/size anges.',
    schema: z.object({
      channelId,
      date: date.optional().describe('Datum (YYYY-MM-DD). Default: idag (svensk tid)'),
      page,
      size,
    }),
    handler: async ({ channelId, date, page, size }) => {
      const day = date ?? todayInSweden();
      const paginate = page !== undefined || size !== undefined;
      const response = await srClient.fetch('scheduledepisodes', {
        channelid: channelId,
        date: day,
        pagination: paginate,
        page,
        size,
      });
      const schedule = response.schedule ?? [];
      return { channelId, date: day, schedule, count: schedule.length, pagination: response.pagination };
    },
  }),
];
