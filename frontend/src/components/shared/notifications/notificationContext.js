// notificationContext.js
import { createContext, useContext } from 'react'

export const NotificationContext = createContext(null)

/**
 * useNotificationContext - Accede al contexto de notificaciones
 * @throws {Error} Si se usa fuera de un NotificationProvider
 */
export function useNotificationContext() {
  const context = useContext(NotificationContext)

  if (!context) {
    throw new Error('useNotificationContext debe ser usado dentro de un NotificationProvider')
  }

  return context
}
