import { useState, useEffect, useCallback } from "react";
import { useRegisterSW } from "virtual:pwa-register/react";

export function usePWAUpdate() {
  const [updateAvailable, setUpdateAvailable] = useState(false);

  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(swUrl, registration) {
      console.log("SW registered:", swUrl);
      
      // Check for updates periodically (every 1 hour)
      if (registration) {
        setInterval(() => {
          registration.update();
        }, 60 * 60 * 1000);
      }
    },
    onRegisterError(error) {
      console.error("SW registration error:", error);
    },
  });

  useEffect(() => {
    setUpdateAvailable(needRefresh);
  }, [needRefresh]);

  const triggerUpdate = useCallback(() => {
    updateServiceWorker(true);
    setUpdateAvailable(false);
  }, [updateServiceWorker]);

  const dismissUpdate = useCallback(() => {
    setUpdateAvailable(false);
    setNeedRefresh(false);
  }, [setNeedRefresh]);

  return {
    updateAvailable,
    triggerUpdate,
    dismissUpdate,
  };
}
