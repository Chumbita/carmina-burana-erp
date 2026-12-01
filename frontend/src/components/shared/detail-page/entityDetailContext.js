// entityDetailContext.js
import { createContext, useContext } from "react";

export const EntityDetailContext = createContext(null);

export function useEntityDetail() {
  const context = useContext(EntityDetailContext);
  if (!context) throw new Error("useEntityDetail debe usarse dentro de EntityDetailPage");
  return context;
}

export function useEntityDetailOptional() {
  return useContext(EntityDetailContext);
}
