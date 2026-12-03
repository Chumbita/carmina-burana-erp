import { QueryClient } from "@tanstack/react-query";

// Configuración transversal de TanStack Query.
// Centralizar aquí los defaults evita que cada feature invente su propio
// staleTime, política de retry o garbage collection.

// Los datos de catálogo del ERP cambian poco: 30s de "freshness" evita
// refetches innecesarios al navegar entre listados y detalles.
export const QUERY_STALE_TIME = 30 * 1000;

// Tiempo que una query inactiva permanece en memoria antes de ser recolectada.
export const QUERY_GC_TIME = 5 * 60 * 1000;

// Reintentos de query: 2 intentos además del inicial, con backoff exponencial
// acotado. Las mutaciones nunca se reintentan por defecto.
export const QUERY_MAX_RETRIES = 2;
export const QUERY_MAX_RETRY_DELAY = 10 * 1000;

// Errores de cliente que no se resuelven repitiendo la petición:
// 400 payload inválido, 401/403 credenciales o permisos, 404 recurso inexistente,
// 409 conflicto de estado, 422 validación de negocio.
const NON_RETRYABLE_STATUS = new Set([400, 401, 403, 404, 409, 422]);

export function shouldRetryQuery(failureCount, error) {
  const status = error?.response?.status;
  if (status && NON_RETRYABLE_STATUS.has(status)) return false;
  return failureCount < QUERY_MAX_RETRIES;
}

export function retryDelay(attemptIndex) {
  return Math.min(1000 * 2 ** attemptIndex, QUERY_MAX_RETRY_DELAY);
}

export const queryDefaultOptions = {
  queries: {
    staleTime: QUERY_STALE_TIME,
    gcTime: QUERY_GC_TIME,
    retry: shouldRetryQuery,
    retryDelay,
    refetchOnWindowFocus: true,
    refetchOnReconnect: true,
  },
  mutations: {
    retry: false,
  },
};

// Factory para tests o para aislar cache por contexto (evita compartir el
// mismo QueryClient entre casos de prueba).
export function createQueryClient(options = {}) {
  return new QueryClient({
    ...queryDefaultOptions,
    ...options,
    defaultOptions: {
      ...queryDefaultOptions,
      ...options.defaultOptions,
      queries: {
        ...queryDefaultOptions.queries,
        ...options.defaultOptions?.queries,
      },
      mutations: {
        ...queryDefaultOptions.mutations,
        ...options.defaultOptions?.mutations,
      },
    },
  });
}

// Instancia única de la aplicación. Se usa dentro de QueryClientProvider y
// también fuera de React (por ejemplo, para limpiar el cache al cerrar sesión).
export const queryClient = createQueryClient();
