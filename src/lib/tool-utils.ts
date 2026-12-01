/**
 * Shared helpers for defining MCP tools.
 */

import { z } from 'zod';

export interface ToolDefinition {
  name: string;
  title: string;
  description: string;
  schema: z.ZodObject;
  handler: (args: any) => Promise<unknown>;
}

/** Define a tool with a handler whose argument type is inferred from the schema. */
export function defineTool<S extends z.ZodObject>(tool: {
  name: string;
  title: string;
  description: string;
  schema: S;
  handler: (args: z.infer<S>) => Promise<unknown>;
}): ToolDefinition {
  return tool;
}

// Reusable parameter schemas
export const page = z.number().int().min(1).optional().describe('Sidnummer (default: 1)');
export const size = z.number().int().min(1).max(100).optional().describe('Antal resultat per sida (default: 10, max: 100)');
export const audioQuality = z.enum(['low', 'normal', 'hi']).optional().describe('Ljudkvalitet på ljudlänkar (default: hi)');
export const date = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Använd formatet YYYY-MM-DD')
  .describe('Datum (YYYY-MM-DD)');
export const dateTime = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2}(:\d{2})?)?$/, 'Använd formatet YYYY-MM-DD eller YYYY-MM-DDTHH:MM:SS')
  .describe('Datum eller datum och tid (YYYY-MM-DD eller YYYY-MM-DDTHH:MM:SS)');
export const channelId = z.number().int().min(1).describe('Kanal-ID, t.ex. 132 (P1), 163 (P2), 164 (P3). Hämta ID:n med list_channels');
export const programId = z.number().int().min(1).describe('Program-ID. Hämta ID:n med search_programs');

/** Today's date in Swedish local time (YYYY-MM-DD). */
export function todayInSweden(): string {
  return new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Stockholm' }).format(new Date());
}
