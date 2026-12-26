/*** Join a Fastify API prefix and an absolute API path without duplicate separators. */
export function resolveFastifyApiPath(
  prefix: string | undefined,
  path: string,
): string {
  return (
    "/" +
    [prefix, path]
      .flatMap((part) => part?.split("/") ?? [])
      .filter(Boolean)
      .join("/")
  );
}
