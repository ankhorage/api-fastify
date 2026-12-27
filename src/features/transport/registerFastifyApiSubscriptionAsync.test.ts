import { afterEach, expect, test } from 'bun:test';
import { type IncomingMessage, request as openRequest } from 'node:http';

import type { FastifyInstance } from 'fastify';

import type { ApiInvalidation, ComposeAuthorizedApiRuntimeOptions } from '@ankhorage/api';

import {
  createFastifyApiServer,
  registerAuthorizedFastifyApiAsync,
  registerFastifyCorsAsync,
} from '../../apiFastify.js';

const ORIGIN = 'http://localhost:8081';
const FRAME = 'event: invalidation\ndata: {"capabilities":["projects.read"]}\n\n';

const servers: FastifyInstance[] = [];

afterEach(async () => {
  await Promise.all(servers.splice(0).map((server) => server.close()));
});

test('sends the headers with configured CORS before any invalidation', async () => {
  const fixture = await createFixtureAsync();
  const stream = await fixture.openAsync({ origin: ORIGIN });

  expect(stream.response.statusCode).toBe(200);
  expect(stream.response.headers).toMatchObject({
    'access-control-allow-origin': ORIGIN,
    'access-control-allow-credentials': 'true',
    'cache-control': 'no-cache, no-transform',
    'content-type': 'text/event-stream; charset=utf-8',
    vary: 'Origin',
  });
  expect(stream.chunks).toEqual([]);

  fixture.emit();
  await Bun.sleep(50);
  expect(stream.chunks.join('')).toBe(FRAME);
  stream.close();
});

test('grants no origin that the CORS configuration does not', async () => {
  const fixture = await createFixtureAsync();
  const stream = await fixture.openAsync({ origin: 'http://other.example' });

  expect(stream.response.headers['access-control-allow-origin']).toBeUndefined();
  stream.close();
});

test('keeps the headers when the source invalidates while subscribing', async () => {
  const fixture = await createFixtureAsync({ emitOnSubscribe: true });
  const stream = await fixture.openAsync({ origin: ORIGIN });
  await Bun.sleep(50);

  expect(stream.response.headers).toMatchObject({
    'access-control-allow-origin': ORIGIN,
    'content-type': 'text/event-stream; charset=utf-8',
  });
  expect(stream.chunks.join('')).toBe(FRAME);
  stream.close();
});

test('rejects an unauthorized subscriber without opening a stream', async () => {
  const fixture = await createFixtureAsync({ authorized: false });
  const stream = await fixture.openAsync({ origin: ORIGIN });
  await Bun.sleep(50);

  expect(stream.response.statusCode).toBe(403);
  expect(stream.response.headers['access-control-allow-origin']).toBe(ORIGIN);
  expect(stream.response.headers['content-type']).toStartWith('application/json');
  expect(JSON.parse(stream.chunks.join(''))).toEqual({
    error: { code: 'forbidden', operationId: 'projects.invalidation' },
  });
  expect(fixture.disposals()).toBe(0);
});

test('stops delivery on revocation and disposes once on disconnect', async () => {
  const fixture = await createFixtureAsync();
  const stream = await fixture.openAsync({ origin: ORIGIN });

  fixture.revoke();
  fixture.emit();
  await Bun.sleep(50);
  expect(stream.chunks).toEqual([]);

  stream.close();
  await Bun.sleep(50);
  expect(fixture.disposals()).toBe(1);
});

/*** Serve one authorized subscription under a route prefix behind a restrictive CORS policy. */
async function createFixtureAsync({ authorized = true, emitOnSubscribe = false } = {}) {
  const state = { authorized, disposals: 0 };
  const listeners = new Set<(invalidation: ApiInvalidation) => void>();
  const invalidation = { capabilities: ['projects.read'] };
  const server = createFastifyApiServer({ forceCloseConnections: true });
  servers.push(server);
  await registerFastifyCorsAsync(server, { origin: [ORIGIN], credentials: true });
  await registerAuthorizedFastifyApiAsync(
    server,
    createComposition(
      () => state.authorized,
      (listener) => {
        listeners.add(listener);
        if (emitOnSubscribe) listener(invalidation);
        return () => {
          state.disposals += 1;
          listeners.delete(listener);
        };
      },
    ),
    { prefix: '/host', subscription: { enabled: true } },
  );
  const address = await server.listen({ host: '127.0.0.1', port: 0 });

  return {
    disposals: () => state.disposals,
    emit: () => listeners.forEach((listener) => listener(invalidation)),
    revoke: () => {
      state.authorized = false;
    },
    openAsync: (headers: Record<string, string>) =>
      openStreamAsync(`${address}/host/api/subscriptions/projects.invalidation`, headers),
  };
}

const READ_CAPABILITY = {
  id: 'projects.read',
  owner: '@ankhorage/projects',
  access: ['read'],
  binding: { kind: 'api', bindableAs: ['source'] },
  label: 'Read projects',
  description: 'Read projects.',
} as const;

/*** Declare the one read that bounds what the subscription may announce. */
function createComposition(
  isAuthorized: () => boolean,
  subscribe: (listener: (invalidation: ApiInvalidation) => void) => () => void,
): ComposeAuthorizedApiRuntimeOptions {
  return {
    context: { appId: 'app', projectId: 'project' },
    authorizeAsync: () => isAuthorized(),
    definition: {
      id: 'projects-api',
      origin: 'internal',
      protocol: 'rest',
      basePath: '/api',
      endpoints: {
        projects: {
          id: 'projects',
          kind: 'http',
          operations: {
            'projects.read': {
              id: 'projects.read',
              protocol: 'http',
              intent: 'read',
              method: 'GET',
              path: '/projects',
            },
          },
        },
      },
      handlers: {
        'projects.read': { operationId: 'projects.read', capability: 'projects.read' },
      },
    },
    resolveHandler: ({ binding, context }) => ({
      capability: READ_CAPABILITY,
      approval: {
        operationId: binding.operationId,
        intent: 'read',
        method: binding.method,
        capabilityId: 'projects.read',
        owner: '@ankhorage/projects',
        scope: context,
      },
      handler: () => ({ body: [] }),
    }),
    subscriptions: {
      'projects.invalidation': () => Promise.resolve({ subscribe }),
    },
  };
}

/*** Resolve as soon as the response headers arrive, and collect whatever follows. */
function openStreamAsync(url: string, headers: Record<string, string>) {
  return new Promise<{ chunks: string[]; response: IncomingMessage; close: () => void }>(
    (resolve, reject) => {
      const outgoing = openRequest(url, { headers });
      outgoing.on('error', reject);
      outgoing.on('response', (response) => {
        const chunks: string[] = [];
        response.on('data', (chunk) => chunks.push(String(chunk)));
        response.on('error', () => undefined);
        resolve({ response, chunks, close: () => outgoing.destroy() });
      });
      outgoing.end();
    },
  );
}
