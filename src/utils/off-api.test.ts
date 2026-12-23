import {
	beforeEach, describe, expect, it, vi,
} from 'vitest';
import {offRequest} from './off-api.js';

const mockFetch = vi.fn();
global.fetch = mockFetch;

const HOST = 'world.openfoodfacts.org';
const ALLOWED_HOSTS = [HOST];
const config = {
	userId: 'user', password: 'pass', userAgent: 'test', country: 'world',
};

const requestedHosts = () => mockFetch.mock.calls.map(([url]) => new URL(url as string).host);

describe('endpoint host check', () => {
	beforeEach(() => {
		mockFetch.mockReset();
		mockFetch.mockImplementation(async () => new Response('{}'));
	});

	const methods = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'];

	it.each(methods)('refuses to send %s requests to another host', async (method) => {
		for (const endpoint of [
			'https://example.com/x',
			'http://example.com/x',
			`http://${HOST}/x`,
			`https://${HOST}.example.com/x`,
			`https://${HOST}@example.com/x`,
			'//example.com/x',
			'\\\\example.com/x',
			'/\\example.com/x',
			'/\t/example.com/x',
			' https://example.com/x',
		]) {
			for (const body of [undefined, {a: 1}]) {
				// eslint-disable-next-line no-await-in-loop
				await expect(offRequest(config, method, endpoint, {}, body)).rejects.toThrow('Endpoint must be a path on');
			}
		}

		expect(mockFetch).not.toHaveBeenCalled();
	});

	it.each(methods)('keeps %s requests that look like a host suffix on the right host', async (method) => {
		for (const endpoint of ['/x', 'x', '.example.com/x', '@example.com/x', ':80@example.com/x', `https://${HOST}/x`]) {
			for (const body of [undefined, {a: 1}]) {
				// eslint-disable-next-line no-await-in-loop
				await offRequest(config, method, endpoint, {}, body).catch(() => undefined);
			}
		}

		expect(mockFetch).toHaveBeenCalled();
		for (const host of requestedHosts()) {
			expect(ALLOWED_HOSTS).toContain(host);
		}
	});
});
