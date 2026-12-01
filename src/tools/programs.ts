/**
 * Program tools: search, details, categories, broadcasts and pod files
 */

import { z } from 'zod';
import { rankByRelevance } from '../lib/search.js';
import { srClient } from '../lib/sr-client.js';
import { channelId, defineTool, page, programId, size } from '../lib/tool-utils.js';

export const programTools = [
  defineTool({
    name: 'search_programs',
    title: 'Sök program',
    description:
      'Sök bland Sveriges Radios program och poddar. Med query söks programnamn och beskrivning igenom och träffarna rangordnas efter relevans. Utan query listas program, valfritt filtrerade på kategori eller kanal. Exempel: query="dokumentär", programCategoryId=82 (Dokumentär), channelId=164 (P3).',
    schema: z.object({
      query: z.string().min(1).optional().describe('Sökord (matchas mot programnamn och beskrivning)'),
      programCategoryId: z
        .number()
        .int()
        .optional()
        .describe('Filtrera på kategori-ID (se list_program_categories)'),
      channelId: channelId.optional().describe('Filtrera på kanal-ID'),
      hasOnDemand: z.boolean().optional().describe('Endast program som går att lyssna på i efterhand'),
      includeArchived: z.boolean().optional().describe('Ta med nedlagda/arkiverade program (default: false)'),
      page,
      size,
    }),
    handler: async ({ query, programCategoryId, channelId, hasOnDemand, includeArchived, page, size }) => {
      const filters = {
        programcategoryid: programCategoryId,
        channelid: channelId,
        isarchived: includeArchived ? undefined : false,
      };

      if (!query) {
        const response = await srClient.fetch('programs', {
          ...filters,
          hasondemand: hasOnDemand,
          page,
          size,
        });
        return { programs: response.programs ?? [], pagination: response.pagination };
      }

      // The API's own filter only does exact matching, so fetch everything and rank locally.
      const response = await srClient.fetch('programs', { ...filters, pagination: false });
      let programs: any[] = response.programs ?? [];
      if (hasOnDemand !== undefined) {
        programs = programs.filter((program) => Boolean(program.hasondemand) === hasOnDemand);
      }
      const ranked = rankByRelevance(
        programs,
        query,
        (program) => program.name,
        (program) => program.description
      );

      const pageSize = size ?? 10;
      const pageNumber = page ?? 1;
      return {
        programs: ranked.slice((pageNumber - 1) * pageSize, pageNumber * pageSize),
        pagination: {
          page: pageNumber,
          size: pageSize,
          totalhits: ranked.length,
          totalpages: Math.ceil(ranked.length / pageSize),
        },
      };
    },
  }),

  defineTool({
    name: 'get_program',
    title: 'Hämta program',
    description:
      'Hämta detaljer om ett program: beskrivning, kanal, kategori, kontaktuppgifter, ansvarig utgivare och om det finns som podd.',
    schema: z.object({ programId }),
    handler: async ({ programId }) => {
      const response = await srClient.fetch(`programs/${programId}`);
      return { program: response.program };
    },
  }),

  defineTool({
    name: 'list_program_categories',
    title: 'Lista programkategorier',
    description:
      'Lista alla programkategorier (t.ex. Nyheter, Dokumentär, Musik, Sport) med ID:n som kan användas i search_programs.',
    schema: z.object({}),
    handler: async () => {
      const response = await srClient.fetch('programcategories', { pagination: false });
      const categories = response.programcategories ?? [];
      return { categories, count: categories.length };
    },
  }),

  defineTool({
    name: 'list_broadcasts',
    title: 'Lista sändningar',
    description:
      'Lista ett programs sändningar som går att lyssna på i efterhand (hela sändningar inklusive musik, tillgängliga i 30 dagar) med ljudlänkar.',
    schema: z.object({ programId, page, size }),
    handler: async ({ programId, page, size }) => {
      const response = await srClient.fetch('broadcasts', { programid: programId, page, size });
      return {
        programName: response.name,
        broadcasts: response.broadcasts ?? [],
        pagination: response.pagination,
      };
    },
  }),

  defineTool({
    name: 'list_podfiles',
    title: 'Lista poddfiler',
    description:
      'Lista ett programs poddfiler (nedladdningsbara mp3-filer) med titel, beskrivning, längd, filstorlek och direktlänk.',
    schema: z.object({ programId, page, size }),
    handler: async ({ programId, page, size }) => {
      const response = await srClient.fetch('podfiles', { programid: programId, page, size });
      return { podfiles: response.podfiles ?? [], pagination: response.pagination };
    },
  }),

  defineTool({
    name: 'get_podfile',
    title: 'Hämta poddfil',
    description: 'Hämta en enskild poddfil med direktlänk, filstorlek, längd och publiceringsdatum.',
    schema: z.object({
      podfileId: z.number().int().describe('Poddfilens ID (från list_podfiles)'),
    }),
    handler: async ({ podfileId }) => {
      const response = await srClient.fetch(`podfiles/${podfileId}`);
      return { podfile: response.podfile };
    },
  }),
];
