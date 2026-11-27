import { serveStdio } from '@modelcontextprotocol/server/stdio';
import { googleSearchConsole } from './google.js';
import { createServer } from './server.js';

serveStdio(() => createServer(googleSearchConsole));
