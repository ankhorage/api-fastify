# @ankhorage/api-fastify

## 0.5.1

### Patch Changes

- 59af354: Keep the headers configured on the reply, including CORS, on the authorized SSE subscription
  response, and send the response headers as soon as the subscription is accepted instead of with the
  first invalidation.

## 0.5.0

### Minor Changes

- 783bdfa: Add an explicitly enabled authorized Server-Sent Events transport for API invalidation subscriptions.

### Patch Changes

- a26a0ee: Support Contracts 27 in the Fastify adapter.

## 0.4.0

### Minor Changes

- 0534a4b: Add the deployable Fastify transport for trusted generated-app external API broker operations.

## 0.3.0

### Minor Changes

- 31e3e74: Require the approved-handler authorization contract from `@ankhorage/api` 0.5.1.

## 0.2.0

### Minor Changes

- ed93101: Host authorized Ankhorage API runtimes through the canonical API composition and upgrade to the published API and Contracts releases.

## 0.1.1

### Patch Changes

- 89652c1: Migrate the Fastify capability catalog to the Contracts 26 declaration, upgrade the Ankh CLI provider to 0.13.1, and integrate the API 0.3.1 runtime. Keep the standalone capability validator test-only.

## 0.1.0

### Minor Changes

- 73af6ed: Publish the Fastify routes inspection command through the canonical capability descriptor contract.
- 1ca021e: Publish the Fastify transport adapter, route registration, server creation, CORS integration, and public host types for the Ankhorage API runtime.
