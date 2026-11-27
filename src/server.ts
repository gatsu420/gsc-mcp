import { McpServer } from '@modelcontextprotocol/server';
import * as z from 'zod/v4';
import type { SearchConsole } from './google.js';

const dimension = z.enum(['country', 'device', 'page', 'query', 'searchAppearance', 'date', 'hour']);
const filter = z.object({
  dimension: z.enum(['country', 'device', 'page', 'query', 'searchAppearance']),
  operator: z.enum(['contains', 'equals', 'notContains', 'notEquals', 'includingRegex', 'excludingRegex']).optional(),
  expression: z.string().max(4096),
});
const inputSchema = z.object({
  siteUrl: z.string().min(1).describe('Exact Search Console property, e.g. sc-domain:example.com or https://example.com/'),
  startDate: z.iso.date().describe('Inclusive start date in YYYY-MM-DD, Pacific Time.'),
  endDate: z.iso.date().describe('Inclusive end date in YYYY-MM-DD, Pacific Time.'),
  dimensions: z.array(dimension).optional().describe('Group results by these dimensions, in order.'),
  type: z.enum(['web', 'image', 'video', 'news', 'discover', 'googleNews']).optional(),
  dimensionFilterGroups: z.array(z.object({
    groupType: z.literal('and').optional(),
    filters: z.array(filter),
  })).optional(),
  aggregationType: z.enum(['auto', 'byPage', 'byProperty', 'byNewsShowcasePanel']).optional(),
  dataState: z.enum(['final', 'all', 'hourly_all']).optional(),
  rowLimit: z.number().int().min(1).max(25000).optional(),
  startRow: z.number().int().min(0).optional(),
}).refine((value) => value.startDate <= value.endDate, {
  message: 'startDate must be on or before endDate',
  path: ['endDate'],
});

function result(value: unknown) {
  return { content: [{ type: 'text' as const, text: JSON.stringify(value, null, 2) }] };
}

function failure(error: unknown) {
  const message = error instanceof Error ? error.message : String(error);
  return { content: [{ type: 'text' as const, text: `Search Console request failed: ${message}` }], isError: true };
}

export function createServer(api: SearchConsole): McpServer {
  const server = new McpServer({ name: 'google-search-console', version: '1.0.0' });
  server.registerTool('list_sites', {
    description: 'List Search Console properties accessible to the configured service account.',
    inputSchema: z.object({}),
    annotations: { readOnlyHint: true },
  }, async () => {
    try { return result(await api.listSites()); } catch (error) { return failure(error); }
  });
  server.registerTool('query_search_analytics', {
    description: 'Query clicks, impressions, CTR and average position for a Search Console property.',
    inputSchema,
    annotations: { readOnlyHint: true },
  }, async ({ siteUrl, ...query }) => {
    try { return result(await api.queryAnalytics(siteUrl, query)); } catch (error) { return failure(error); }
  });
  return server;
}
