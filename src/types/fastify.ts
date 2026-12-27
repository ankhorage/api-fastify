import type { FastifyCorsOptions } from '@fastify/cors';
import type { FastifyInstance, FastifyReply, FastifyRequest, FastifyServerOptions } from 'fastify';

import type {
  ApiOperationBinding,
  ComposeAuthorizedApiRuntimeOptions,
  CreateTrustedExternalApiBrokerOptions,
  TrustedExternalApiBrokerContext,
} from '@ankhorage/api';

export type {
  ComposeAuthorizedApiRuntimeOptions,
  FastifyCorsOptions,
  FastifyInstance,
  FastifyReply,
  FastifyRequest,
  FastifyServerOptions,
};

export interface FastifyApiTransportRequest {
  readonly reply: FastifyReply;
  readonly request: FastifyRequest;
}

/*** Describe one authenticated caller supplied by the deployable Fastify host. */
export type FastifyAuthenticatedCaller = Readonly<Record<string, unknown>>;

export interface RegisterFastifyApiOptions {
  readonly prefix?: string;
}

/*** Explicitly enable the authenticated SSE invalidation transport on an authorized API runtime. */
export interface RegisterAuthorizedFastifyApiOptions extends RegisterFastifyApiOptions {
  readonly subscription?: {
    readonly enabled: true;
  };
}

export interface FastifyRegisteredOperation {
  readonly binding: ApiOperationBinding;
  readonly path: string;
}

/*** Configure the host-owned dependencies for one generated-app external API broker route. */
export interface RegisterTrustedExternalApiBrokerFastifyOptions {
  readonly authorizeAsync: CreateTrustedExternalApiBrokerOptions['authorizeAsync'];
  readonly executeOperationAsync: CreateTrustedExternalApiBrokerOptions['executeOperationAsync'];
  readonly resolveCredentialsAsync: CreateTrustedExternalApiBrokerOptions['resolveCredentialsAsync'];
  readonly resolveOperationAsync: CreateTrustedExternalApiBrokerOptions['resolveOperationAsync'];
  readonly validateInputAsync: CreateTrustedExternalApiBrokerOptions['validateInputAsync'];
  readonly authenticateCallerAsync: (
    request: FastifyRequest,
  ) => FastifyAuthenticatedCaller | Promise<FastifyAuthenticatedCaller | undefined> | undefined;
  readonly resolveScopeAsync: (input: {
    readonly caller: FastifyAuthenticatedCaller;
    readonly request: FastifyRequest;
  }) =>
    | Promise<TrustedExternalApiBrokerContext['scope'] | undefined>
    | TrustedExternalApiBrokerContext['scope']
    | undefined;
}

/*** Describe the route registered for the deployable generated-app external API broker. */
export interface FastifyTrustedExternalApiBrokerRoute {
  readonly path: string;
}
