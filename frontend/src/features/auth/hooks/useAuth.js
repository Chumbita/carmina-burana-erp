import { useContext } from "react";

import { AuthContext } from "../context/authContext";

/**
 * Hook de acceso al contexto de sesión.
 * Debe consumirse dentro de <AuthProvider />.
 */
export function useAuth() {
  return useContext(AuthContext);
}
