import type { FastifyInstance, FastifyReply } from 'fastify';

import type { ApiRuntime } from '@ankhorage/api';

import type { RegisterAuthorizedFastifyApiOptions } from '../../types/fastify.js';

import { toFastifyApiRequest } from './createFastifyApiAdapter.js';
import { formatFastifySseInvalidation } from './formatFastifySseInvalidation.js';
import { resolveFastifyApiPath } from './resolveFastifyApiPath.js';
import { sendFastifyApiResponse } from './sendFastifyApiResponse.js';

/***
 * Register the opt-in authorized invalidation stream.
 *
 * Consumers open `GET <prefix><definition.basePath>/subscriptions/:operationId` with their normal
 * authentication headers. A successful response is `text/event-stream`; each invalidation is
 * framed as `event: invalidation` and `data: {"capabilities":[...]}` followed by a blank line.
 * The route delegates authorization and source selection to the composed `ApiRuntime`.
 */
export function registerFastifyApiSubscriptionAsync(
  server: FastifyInstance,
  runtime: ApiRuntime,
  options: RegisterAuthorizedFastifyApiOptions,
): Promise<void> {
  const path = resolveFastifyApiPath(
    options.prefix,
    `${runtime.definition.basePath}/subscriptions/:operationId`,
  );

  server.get(path, async (request, reply) => {
    const result = await runtime.subscribeAsync({
      request: toFastifyApiRequest({ request, reply }, readOperationId(request.params)),
      signal: request.signal,
      listener: (invalidation) => {
        // A source may invalidate before the subscribe call returns.
        openFastifySseStream(reply);
        reply.raw.write(formatFastifySseInvalidation(invalidation));
      },
    });

    if (result.status === 'rejected') {
      return sendFastifyApiResponse(result.response, { request, reply });
    }

    if (request.signal.aborted) {
      result.dispose();
      return;
    }

    openFastifySseStream(reply);
    attachFastifySubscriptionDisposal(request.signal, reply, result.dispose);
  });

  return Promise.resolve();
}

/***
 * Commit the stream response once and send its headers immediately. Hijacking bypasses the Fastify
 * reply, so the headers already configured on it, such as CORS, are carried over explicitly.
 */
function openFastifySseStream(reply: FastifyReply): void {
  if (reply.raw.headersSent) return;

  reply.hijack();
  for (const [name, value] of Object.entries(reply.getHeaders())) {
    if (value !== undefined) reply.raw.setHeader(name, value);
  }
  reply.raw.writeHead(200, {
    'cache-control': 'no-cache, no-transform',
    connection: 'keep-alive',
    'content-type': 'text/event-stream; charset=utf-8',
  });
  reply.raw.flushHeaders();
}

/*** Read the only client-selected subscription identifier from the fixed Fastify route. */
function readOperationId(params: unknown): string {
  if (
    typeof params === 'object' &&
    params !== null &&
    'operationId' in params &&
    typeof params.operationId === 'string'
  ) {
    return params.operationId;
  }

  return '';
}

/*** Dispose the runtime subscription when Fastify observes either request abort or response close. */
function attachFastifySubscriptionDisposal(
  signal: AbortSignal,
  reply: FastifyReply,
  dispose: () => void,
): void {
  const close = () => {
    signal.removeEventListener('abort', close);
    reply.raw.removeListener('close', close);
    dispose();
  };

  signal.addEventListener('abort', close, { once: true });
  reply.raw.once('close', close);

  if (signal.aborted) close();
}
