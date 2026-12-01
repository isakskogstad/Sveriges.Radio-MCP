/**
 * Traffic tools: traffic messages and traffic areas
 */

import { z } from 'zod';
import { srClient } from '../lib/sr-client.js';
import { date, defineTool, page, size } from '../lib/tool-utils.js';

export const trafficTools = [
  defineTool({
    name: 'get_traffic_messages',
    title: 'Hämta trafikmeddelanden',
    description:
      'Hämta trafikmeddelanden (olyckor, köer, vägarbeten, störningar i kollektivtrafiken) från Sveriges Radios trafikredaktion. Kan filtreras på trafikområde. priority: 1 = mycket allvarlig händelse, 2 = stor händelse, 3 = störning, 4 = information, 5 = mindre störning. category: 0 = vägtrafik, 1 = kollektivtrafik, 2 = planerad störning, 3 = övrigt.',
    schema: z.object({
      trafficAreaName: z
        .string()
        .min(1)
        .optional()
        .describe('Trafikområde, t.ex. "Stockholm", "Göteborg", "Norrbotten" (se get_traffic_areas)'),
      date: date.optional().describe('Endast meddelanden från detta datum (YYYY-MM-DD)'),
      page,
      size,
    }),
    handler: async ({ trafficAreaName, date, page, size }) => {
      const response = await srClient.fetch('traffic/messages', {
        trafficareaname: trafficAreaName,
        date,
        page,
        size,
      });
      return { messages: response.messages ?? [], pagination: response.pagination };
    },
  }),

  defineTool({
    name: 'get_traffic_areas',
    title: 'Hämta trafikområden',
    description:
      'Lista alla trafikområden, eller ange latitude och longitude för att få reda på vilket trafikområde en position tillhör.',
    schema: z.object({
      latitude: z.number().min(-90).max(90).optional().describe('Latitud (WGS84), anges tillsammans med longitude'),
      longitude: z.number().min(-180).max(180).optional().describe('Longitud (WGS84), anges tillsammans med latitude'),
    }),
    handler: async ({ latitude, longitude }) => {
      if (latitude !== undefined && longitude !== undefined) {
        const response = await srClient.fetch('traffic/areas', { latitude, longitude });
        return { area: response.area ?? null };
      }
      const response = await srClient.fetch('traffic/areas', { pagination: false });
      const areas = response.areas ?? [];
      return { areas, count: areas.length };
    },
  }),
];
