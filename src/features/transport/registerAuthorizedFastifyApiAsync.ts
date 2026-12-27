import type { FastifyInstance } from 'fastify';

import {
  composeAuthorizedApiRuntime,
  type ComposeAuthorizedApiRuntimeOptions,
} from '@ankhorage/api';

import type {
  FastifyRegisteredOperation,
  RegisterAuthorizedFastifyApiOptions,
} from '../../types/fastify.js';

import { registerFastifyApiAsync } from './registerFastifyApiAsync.js';
import { registerFastifyApiSubscriptionAsync } from './registerFastifyApiSubscriptionAsync.js';

/*** Compose authorized API handlers before registering their canonical operation bindings with Fastify. */
export async function registerAuthorizedFastifyApiAsync(
  server: FastifyInstance,
  composition: ComposeAuthorizedApiRuntimeOptions,
  options: RegisterAuthorizedFastifyApiOptions = {},
): Promise<readonly FastifyRegisteredOperation[]> {
  const runtime = composeAuthorizedApiRuntime(composition);

  if (options.subscription?.enabled) {
    await registerFastifyApiSubscriptionAsync(server, runtime, options);
  }

  return registerFastifyApiAsync(server, runtime, options);
}
