import { useMutation } from "@tanstack/react-query";

import { userService } from "@/lib/api/userService";
import { buildChangePasswordPayload } from "../dto/user.dto";

/**
 * useChangePassword - Mutación de cambio de contraseña.
 * Expone estado de carga, error y éxito; no lanza hacia el componente.
 *
 * `changePassword` conserva la firma previa `(currentPassword, newPassword)` y
 * resuelve `null` en error, para que el formulario no tenga que capturar.
 */
export function useChangePassword() {
  const mutation = useMutation({
    mutationFn: ({ currentPassword, newPassword }) =>
      userService.changePassword(
        buildChangePasswordPayload(currentPassword, newPassword),
      ),
  });

  const changePassword = async (currentPassword, newPassword) => {
    try {
      return await mutation.mutateAsync({ currentPassword, newPassword });
    } catch {
      return null;
    }
  };

  return {
    changePassword,
    loading: mutation.isPending,
    error: mutation.isError ? mutation.error.message : null,
    success: mutation.isSuccess,
  };
}
