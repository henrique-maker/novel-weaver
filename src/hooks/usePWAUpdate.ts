import { useState, useEffect, useCallback } from "react";
import { useRegisterSW } from "virtual:pwa-register/react";

export function usePWAUpdate() {
  const [updateAvailable, setUpdateAvailable] = useState(false);

  const isLocalhost =
    typeof window !== "undefined" &&
    (window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1");

  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    immediate: !isLocalhost,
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
    if (!isLocalhost) return;
    if (!("serviceWorker" in navigator)) return;

    // Ensure localhost never gets stuck on stale SW caches.
    navigator.serviceWorker.getRegistrations().then((regs) => {
      if (!regs.length) return;
      regs.forEach((r) => r.unregister());
    });
  }, [isLocalhost]);

  useEffect(() => {
    setUpdateAvailable(isLocalhost ? false : needRefresh);
  }, [needRefresh]);

  const triggerUpdate = useCallback(() => {
    if (isLocalhost) return;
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
