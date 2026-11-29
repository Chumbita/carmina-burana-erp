import { createContext } from "react";

/**
 * Contexto de sesión del feature auth.
 * Mantiene en memoria el usuario autenticado y expone login/logout.
 */
export const AuthContext = createContext(null);
