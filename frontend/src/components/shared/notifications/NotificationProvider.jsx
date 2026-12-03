// NotificationProvider.jsx
import { useCallback, useMemo, useState } from 'react'

import { NotificationContext } from './notificationContext'

/**
 * NotificationProvider - Proveedor de contexto para notificaciones temporales globales
 */
export function NotificationProvider({ children }) {
  const [activeNotifications, setActiveNotifications] = useState([])

  const addNotification = useCallback((notificationData) => {
    const newNotification = {
      id: Date.now() + Math.random(),
      ...notificationData
    }
    setActiveNotifications(prev => [...prev, newNotification])
  }, [])

  const removeNotification = useCallback((notificationId) => {
    setActiveNotifications(prev => prev.filter(n => n.id !== notificationId))
  }, [])

  const contextValue = useMemo(() => ({
    activeNotifications,
    addNotification,
    removeNotification
  }), [activeNotifications, addNotification, removeNotification])

  return (
    <NotificationContext.Provider value={contextValue}>
      {children}
    </NotificationContext.Provider>
  )
}
