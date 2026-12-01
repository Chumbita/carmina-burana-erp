// EntityDetailProvider.jsx
import { useCallback, useMemo, useState } from "react";

import { EntityDetailContext } from "./entityDetailContext";

export function EntityDetailProvider({ children }) {
  const [refreshKey, setRefreshKey] = useState(0);

  const handleUpdated = useCallback(() => setRefreshKey((prev) => prev + 1), []);

  const value = useMemo(() => ({ refreshKey, handleUpdated }), [refreshKey, handleUpdated]);

  return (
    <EntityDetailContext.Provider value={value}>
      {children}
    </EntityDetailContext.Provider>
  );
}
