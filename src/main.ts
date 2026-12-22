#!/usr/bin/env node
import {StdioServerTransport} from '@modelcontextprotocol/sdk/server/stdio.js';
import type {Transport} from '@modelcontextprotocol/sdk/shared/transport.js';
import {createServer} from './index.js';
import type {Config} from './tools/types.js';

function setupSignalHandlers(cleanup: () => Promise<void>): void {
	process.on('SIGINT', async () => {
		await cleanup();
		process.exit(0);
	});
	process.on('SIGTERM', async () => {
		await cleanup();
		process.exit(0);
	});
}

function getConfig(): Config {
	const userAgent = process.env.OFF_USER_AGENT;
	if (!userAgent) {
		console.error('openfoodfacts-mcp: OFF_USER_AGENT is required');
		console.error('Example: OFF_USER_AGENT="openfoodfacts-mcp/1.0.0 (you@example.com)"');
		process.exit(1);
	}

	const config: Config = {
		userAgent,
		country: process.env.OFF_COUNTRY || 'world',
	};

	if (process.env.OFF_USER_ID) {
		config.userId = process.env.OFF_USER_ID;
	}

	if (process.env.OFF_PASSWORD) {
		config.password = process.env.OFF_PASSWORD;
	}

	return config;
}

const transport = process.env.MCP_TRANSPORT || 'stdio';

if (transport !== 'stdio') {
	console.error(`Unsupported transport: ${transport}. openfoodfacts-mcp only supports stdio. HTTP transport was removed because it exposed the configured Open Food Facts account without authentication; to serve it over HTTP, put a stdio-to-HTTP proxy with authentication in front of it.`);
	process.exit(1);
}

(async () => {
	const server = createServer(getConfig());
	setupSignalHandlers(async () => server.close());

	const stdioTransport = new StdioServerTransport();
	await server.connect(stdioTransport as Transport);
	console.error('openfoodfacts-mcp running on stdio');
})();
