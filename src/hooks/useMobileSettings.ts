import { useState, useEffect, useCallback } from 'react';

export type ReadingTheme = 'default' | 'sepia' | 'night';

interface MobileSettings {
  fontSize: number;
  readingTheme: ReadingTheme;
  fullscreenReading: boolean;
}

const MOBILE_SETTINGS_KEY = 'lns_mobile_settings';

const DEFAULT_SETTINGS: MobileSettings = {
  fontSize: 16,
  readingTheme: 'default',
  fullscreenReading: false,
};

export function useMobileSettings() {
  const [settings, setSettings] = useState<MobileSettings>(DEFAULT_SETTINGS);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(MOBILE_SETTINGS_KEY);
      if (saved) {
        setSettings({ ...DEFAULT_SETTINGS, ...JSON.parse(saved) });
      }
    } catch (e) {
      void e;
    }
  }, []);

  const updateSettings = useCallback((updates: Partial<MobileSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...updates };
      localStorage.setItem(MOBILE_SETTINGS_KEY, JSON.stringify(next));
      return next;
    });
  }, []);

  const setFontSize = useCallback((size: number) => {
    updateSettings({ fontSize: Math.max(12, Math.min(24, size)) });
  }, [updateSettings]);

  const setReadingTheme = useCallback((theme: ReadingTheme) => {
    updateSettings({ readingTheme: theme });
  }, [updateSettings]);

  const toggleFullscreen = useCallback(() => {
    updateSettings({ fullscreenReading: !settings.fullscreenReading });
  }, [settings.fullscreenReading, updateSettings]);

  return {
    ...settings,
    setFontSize,
    setReadingTheme,
    toggleFullscreen,
  };
}
