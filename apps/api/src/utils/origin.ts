const MUTATION_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

export function isMutationMethod(method: string): boolean {
  return MUTATION_METHODS.has(method.toUpperCase());
}

export function isOriginAllowed(
  origin: string,
  configuredOrigins: string | undefined
): boolean {
  return (configuredOrigins ?? 'http://localhost:8081,http://127.0.0.1:8081')
    .split(',')
    .some((entry) => entry.trim() === origin);
}

export function isValidCookieMutationOrigin(
  requestUrl: string,
  originHeader: string | undefined,
  configuredOrigins: string | undefined
): boolean {
  if (!originHeader) return false;
  try {
    if (originHeader === new URL(requestUrl).origin) return true;
  } catch {
    return false;
  }
  return isOriginAllowed(originHeader, configuredOrigins);
}
