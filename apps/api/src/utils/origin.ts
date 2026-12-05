const MUTATION_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

export function isMutationMethod(method: string): boolean {
  return MUTATION_METHODS.has(method.toUpperCase());
}

export function isOriginAllowed(
  origin: string,
  configuredOrigins: string | undefined
): boolean {
  let parsedOrigin: URL;
  try {
    parsedOrigin = new URL(origin);
  } catch {
    return false;
  }

  const allowed = (
    configuredOrigins ?? 'http://localhost:8081,http://127.0.0.1:8081'
  )
    .split(',')
    .map((entry) => entry.trim())
    .filter(Boolean);

  return allowed.some((pattern) => {
    if (pattern.startsWith('https://*.')) {
      const hostSuffix = pattern.slice('https://*'.length);
      return (
        parsedOrigin.protocol === 'https:' &&
        parsedOrigin.hostname.endsWith(hostSuffix)
      );
    }
    return origin === pattern;
  });
}

export function isValidCookieMutationOrigin(
  requestUrl: string,
  originHeader: string | undefined,
  configuredOrigins: string | undefined
): boolean {
  if (!originHeader) return false;

  try {
    if (originHeader === new URL(requestUrl).origin) {
      return true;
    }
  } catch {
    return false;
  }

  return isOriginAllowed(originHeader, configuredOrigins);
}
