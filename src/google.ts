import { GoogleAuth } from 'google-auth-library';

const baseUrl = 'https://www.googleapis.com/webmasters/v3';
const auth = new GoogleAuth({
  scopes: ['https://www.googleapis.com/auth/webmasters.readonly'],
});

export interface SearchConsole {
  listSites(): Promise<unknown>;
  queryAnalytics(siteUrl: string, query: Record<string, unknown>): Promise<unknown>;
}

export const googleSearchConsole: SearchConsole = {
  async listSites() {
    const client = await auth.getClient();
    const response = await client.request({ url: `${baseUrl}/sites` });
    return response.data;
  },
  async queryAnalytics(siteUrl, query) {
    const client = await auth.getClient();
    const response = await client.request({
      url: `${baseUrl}/sites/${encodeURIComponent(siteUrl)}/searchAnalytics/query`,
      method: 'POST',
      data: query,
    });
    return response.data;
  },
};
