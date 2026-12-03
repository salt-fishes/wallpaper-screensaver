import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

const ConfigContext = createContext(null);

export function ConfigProvider({ children }) {
  const [config, setConfigState] = useState(null);

  useEffect(() => {
    const api = window.electronAPI?.config;
    if (!api) return undefined;

    let mounted = true;
    api
      .get()
      .then((data) => {
        if (mounted) setConfigState(data);
      })
      .catch(() => {});

    const unsubscribe = api.onChange((data) => {
      if (mounted) setConfigState(data);
    });

    return () => {
      mounted = false;
      if (typeof unsubscribe === 'function') unsubscribe();
    };
  }, []);

  const setConfig = useCallback(async (key, value) => {
    const next = await window.electronAPI.config.set(key, value);
    setConfigState(next);
    return next;
  }, []);

  const setMany = useCallback(async (obj) => {
    const next = await window.electronAPI.config.setMany(obj);
    setConfigState(next);
    return next;
  }, []);

  const value = useMemo(() => ({ config, setConfig, setMany }), [config, setConfig, setMany]);

  return <ConfigContext.Provider value={value}>{children}</ConfigContext.Provider>;
}

export function useConfig() {
  const ctx = useContext(ConfigContext);
  if (!ctx) {
    throw new Error('useConfig must be used inside ConfigProvider');
  }
  return ctx;
}
