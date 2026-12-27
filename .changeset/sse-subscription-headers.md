---
'@ankhorage/api-fastify': patch
---

Keep the headers configured on the reply, including CORS, on the authorized SSE subscription
response, and send the response headers as soon as the subscription is accepted instead of with the
first invalidation.
