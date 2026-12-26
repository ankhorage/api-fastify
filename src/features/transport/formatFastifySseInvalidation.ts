import type { ApiInvalidation } from "@ankhorage/api";

/*** Serialize only the canonical invalidation payload with standard Server-Sent Event framing. */
export function formatFastifySseInvalidation(
  invalidation: ApiInvalidation,
): string {
  return `event: invalidation\ndata: ${JSON.stringify({ capabilities: [...invalidation.capabilities] })}\n\n`;
}
