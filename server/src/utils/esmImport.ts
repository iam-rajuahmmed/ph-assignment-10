/**
 * Preserves native ESM dynamic import() in TypeScript CommonJS builds so
 * ESM-only dependencies (such as `jose` and `better-auth/crypto`) load
 * without ERR_REQUIRE_ESM across Node 20+ serverless runtimes.
 */
export const importEsm = new Function(
  'specifier',
  'return import(specifier);'
) as <T>(specifier: string) => Promise<T>;
