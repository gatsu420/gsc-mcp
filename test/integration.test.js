import test from 'node:test';
import assert from 'node:assert/strict';
import { Client, InMemoryTransport } from '@modelcontextprotocol/client';
import { StdioClientTransport } from '@modelcontextprotocol/client/stdio';
import { createServer } from '../dist/server.js';

test('MCP tools list sites, query analytics, and report errors', async (t) => {
  const requests = [];
  const api = {
    async listSites() { return { siteEntry: [{ siteUrl: 'sc-domain:example.com', permissionLevel: 'siteFullUser' }] }; },
    async queryAnalytics(site, query) {
      requests.push({ site, query });
      if (site === 'forbidden') throw new Error('Permission denied');
      return { rows: [{ keys: ['example'], clicks: 5, impressions: 100, ctr: 0.05, position: 2 }] };
    },
  };
  const server = createServer(api);
  const client = new Client({ name: 'integration-test', version: '1.0.0' });
  const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
  await server.connect(serverTransport);
  await client.connect(clientTransport);
  t.after(async () => { await client.close(); await server.close(); });

  const tools = await client.listTools();
  assert.deepEqual(tools.tools.map((tool) => tool.name).sort(), ['list_sites', 'query_search_analytics']);
  const sites = await client.callTool({ name: 'list_sites', arguments: {} });
  assert.equal(JSON.parse(sites.content[0].text).siteEntry[0].siteUrl, 'sc-domain:example.com');

  const args = {
    siteUrl: 'sc-domain:example.com', startDate: '2026-01-01', endDate: '2026-01-31',
    dimensions: ['query'], rowLimit: 50,
    dimensionFilterGroups: [{ filters: [{ dimension: 'query', operator: 'contains', expression: 'example' }] }],
  };
  const analytics = await client.callTool({ name: 'query_search_analytics', arguments: args });
  assert.equal(JSON.parse(analytics.content[0].text).rows[0].clicks, 5);
  const { siteUrl, ...query } = args;
  assert.deepEqual(requests[0], { site: siteUrl, query });

  const invalid = await client.callTool({ name: 'query_search_analytics', arguments: { ...args, rowLimit: 25001 } });
  assert.equal(invalid.isError, true);
  const reversed = await client.callTool({ name: 'query_search_analytics', arguments: { ...args, startDate: '2026-02-01' } });
  assert.equal(reversed.isError, true);
  const denied = await client.callTool({ name: 'query_search_analytics', arguments: { ...args, siteUrl: 'forbidden' } });
  assert.equal(denied.isError, true);
  assert.match(denied.content[0].text, /Permission denied/);
});

test('stdio server starts and advertises tools', async (t) => {
  const client = new Client({ name: 'stdio-test', version: '1.0.0' });
  const transport = new StdioClientTransport({ command: process.execPath, args: ['dist/index.js'] });
  t.after(async () => { await client.close(); });
  await client.connect(transport);
  const result = await client.listTools();
  assert.deepEqual(result.tools.map((tool) => tool.name).sort(), ['list_sites', 'query_search_analytics']);
});
