import { useCallback, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { notificationService } from "@/lib/api/notificationService";
import { queryKeys } from "@/lib/query-keys";

const NOTIFICATIONS_KEY = queryKeys.notifications.all;

// Copy de UI de cada acción: vive acá para que el componente no tenga que
// traducir el estado interno de cada mutación.
const MARK_READ_ERROR = "No se pudo marcar la notificación";
const MARK_ALL_READ_ERROR = "No se pudieron marcar las notificaciones";
const DISMISS_ERROR = "No se pudo ocultar la notificación";
const LOAD_ERROR = "No se pudieron cargar las notificaciones";

const markOneRead = (key) => (current = []) =>
  current.map((notification) =>
    notification.key === key ? { ...notification, read: true } : notification
  );

const markAllRead = (current = []) =>
  current.map((notification) => ({ ...notification, read: true }));

const removeOne = (key) => (current = []) =>
  current.filter((notification) => notification.key !== key);

/**
 * useNotifications - Bandeja de notificaciones del usuario.
 *
 * Encapsula la query de la bandeja y las tres mutaciones (`markRead`,
 * `markAllRead`, `dismiss`) con actualización optimista: snapshot →
 * `setQueryData` → rollback en error → invalidación en éxito.
 *
 * El mensaje de error se guarda como estado explícito y no se deriva de
 * `mutation.isError`: ese flag persiste hasta que la misma mutación vuelve a
 * ejecutarse, así que un fallo viejo taparía toda la bandeja aunque la acción
 * siguiente haya salido bien. Se limpia al iniciar cualquier acción y se fija
 * en `onError`, por lo que siempre se muestra el mensaje de la acción más
 * reciente.
 */
export function useNotifications() {
  const queryClient = useQueryClient();
  const [actionError, setActionError] = useState("");

  const notificationsQuery = useQuery({
    queryKey: NOTIFICATIONS_KEY,
    queryFn: notificationService.getAll,
  });

  // Snapshot previo compartido por las tres mutaciones: si el backend falla,
  // la lista vuelve exactamente al estado que tenía antes del click.
  const snapshot = useCallback(async () => {
    await queryClient.cancelQueries({ queryKey: NOTIFICATIONS_KEY });
    return queryClient.getQueryData(NOTIFICATIONS_KEY);
  }, [queryClient]);

  const restore = useCallback(
    (context) => {
      if (context?.previous !== undefined) {
        queryClient.setQueryData(NOTIFICATIONS_KEY, context.previous);
      }
    },
    [queryClient]
  );

  const reconcile = useCallback(
    () => queryClient.invalidateQueries({ queryKey: NOTIFICATIONS_KEY }),
    [queryClient]
  );

  const markReadMutation = useMutation({
    mutationFn: (key) => notificationService.markRead(key),
    onMutate: async (key) => {
      setActionError("");
      const previous = await snapshot();
      queryClient.setQueryData(NOTIFICATIONS_KEY, markOneRead(key));
      return { previous };
    },
    onError: (_error, _key, context) => {
      restore(context);
      setActionError(MARK_READ_ERROR);
    },
    onSuccess: reconcile,
  });

  const markAllReadMutation = useMutation({
    mutationFn: () => notificationService.markAllRead(),
    onMutate: async () => {
      setActionError("");
      const previous = await snapshot();
      queryClient.setQueryData(NOTIFICATIONS_KEY, markAllRead);
      return { previous };
    },
    onError: (_error, _variables, context) => {
      restore(context);
      setActionError(MARK_ALL_READ_ERROR);
    },
    onSuccess: reconcile,
  });

  const dismissMutation = useMutation({
    mutationFn: (key) => notificationService.dismiss(key),
    onMutate: async (key) => {
      setActionError("");
      const previous = await snapshot();
      queryClient.setQueryData(NOTIFICATIONS_KEY, removeOne(key));
      return { previous };
    },
    onError: (_error, _key, context) => {
      restore(context);
      setActionError(DISMISS_ERROR);
    },
    onSuccess: reconcile,
  });

  const notifications = notificationsQuery.data ?? [];

  // Sólo se informa la falla de carga cuando no hay datos que mostrar: un error
  // del refetch de reconciliación no debe tapar una acción que salió bien.
  const loadError =
    notificationsQuery.data === undefined && notificationsQuery.error ? LOAD_ERROR : "";

  return {
    notifications,
    isLoading: notificationsQuery.isPending,
    error: actionError || loadError,
    unreadCount: notifications.filter((notification) => !notification.read).length,
    refetch: notificationsQuery.refetch,
    markAsRead: (key) => markReadMutation.mutate(key),
    markAllAsRead: () => markAllReadMutation.mutate(),
    dismiss: (key) => dismissMutation.mutate(key),
  };
}
