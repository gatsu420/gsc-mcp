# Google Search Console MCP server

A read-only MCP server for Google Search Console. It uses standard input and output (stdio) and Google Application Default Credentials.

## Requirements

- Node.js 20 or later and npm.
- A Google Cloud project with the Google Search Console API enabled.
- A service account with access to each Search Console property you want to query.

## Setup

1. In Google Cloud, enable the **Google Search Console API** for your project.
2. Create a service account. In Search Console, add its email address as a user of each property. A property owner can do this in **Settings → Users and permissions**.
3. Create and download a JSON key for the service account, if you are using a local key. Keep this file private and outside this repository. Google Application Default Credentials also support keyless credentials when available in your environment.
4. Install and build:

   ```sh
   npm install
   npm run build
   ```

5. Add this server to your MCP client's configuration. Replace both paths with absolute paths:

   ```json
   {
     "mcpServers": {
       "google-search-console": {
         "command": "node",
         "args": ["/absolute/path/to/gsc-mcp/dist/index.js"],
         "env": {
           "GOOGLE_APPLICATION_CREDENTIALS": "/absolute/path/to/service-account.json"
         }
       }
     }
   }
   ```

Restart your MCP client. The server uses the read-only Search Console OAuth scope. Never commit a service-account key or share it with an MCP client you do not trust.

## Tools

- `list_sites`: List properties available to the service account.
- `query_search_analytics`: Query a property by its exact URL, date range, optional dimensions, filters, search type, aggregation, data state, row limit, and offset. Dates are inclusive and use Pacific Time. For domain properties, use a value such as `sc-domain:example.com`; for URL-prefix properties, include the full prefix and trailing slash as shown in Search Console.

Example arguments for `query_search_analytics`:

```json
{
  "siteUrl": "sc-domain:example.com",
  "startDate": "2026-01-01",
  "endDate": "2026-01-31",
  "dimensions": ["query", "page"],
  "rowLimit": 100
}
```

The API may return only a subset of all rows. Use `startRow` and `rowLimit` to page through available results. Search Console may not have data for recent dates.

## Test

```sh
npm test
```

The integration tests exercise MCP tool calls with a fake Search Console backend and verify the stdio server starts. They do not contact Google or validate real credentials.
