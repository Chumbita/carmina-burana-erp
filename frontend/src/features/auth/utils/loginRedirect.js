const DEFAULT_REDIRECT = "/dashboard";

/** Ruta interna pedida en `?from=`, o null si falta o apunta a otro sitio. */
function requestedPath(search) {
  const from = new URLSearchParams(search).get("from");
  if (!from?.startsWith("/")) return null;
  try {
    const url = new URL(from, window.location.origin);
    // "/.//otro.com" resuelve a "//otro.com", que el navegador toma como otro sitio.
    const isInternal = url.origin === window.location.origin && !url.pathname.startsWith("//");
    return isInternal ? url.pathname : null;
  } catch {
    return null;
  }
}

/**
 * A dónde ir después del login: la página que pidió el usuario o el dashboard.
 * Llega en el estado del router (AuthGuard) o en la URL (recarga de privateClient).
 */
export function loginRedirect(location) {
  return location.state?.from?.pathname || requestedPath(location.search) || DEFAULT_REDIRECT;
}
