import { useEffect, useState } from 'react';
import { WEATHER_ICONS } from '../screensaver/screensaverUtils';

const QUOTE_INTERVAL_MS = 3600000;
const WEATHER_INTERVAL_MS = 1800000;

function pickQuote(customQuotes) {
  if (Array.isArray(customQuotes) && customQuotes.length > 0) {
    return customQuotes[Math.floor(Math.random() * customQuotes.length)];
  }
  return 'One Step Ahead';
}

/**
 * 天气、电池、座右铭等屏保附加信息。
 * 设置页预览和屏保共用同一套逻辑，保证展示一致。
 */
export function useScreensaverInfo(config) {
  const [weather, setWeather] = useState(null);
  const [battery, setBattery] = useState(null);
  const [quote, setQuote] = useState('');

  const showQuote = !!config?.showQuote;
  const showWeather = !!config?.showWeather;
  const showBattery = !!config?.showBattery;
  const quotesKey = JSON.stringify(config?.customQuotes || []);

  useEffect(() => {
    if (!showQuote) {
      setQuote('');
      return undefined;
    }

    const customQuotes = config?.customQuotes || [];
    setQuote(pickQuote(customQuotes));
    const timer = setInterval(() => setQuote(pickQuote(customQuotes)), QUOTE_INTERVAL_MS);
    return () => clearInterval(timer);
  }, [showQuote, quotesKey]);

  useEffect(() => {
    if (!showWeather) {
      setWeather(null);
      return undefined;
    }

    let cancelled = false;
    const controller = new AbortController();

    async function fetchWeather() {
      try {
        const res = await fetch('https://wttr.in/?format=j1', { signal: controller.signal });
        const data = await res.json();
        if (cancelled) return;

        const area = data.nearest_area?.[0];
        const current = data.current_condition?.[0];
        if (!area || !current) return;

        const desc = current.weatherDesc?.[0]?.value || '';
        setWeather({
          temp: current.temp_C,
          desc,
          icon: WEATHER_ICONS[desc] || '🌤️',
          city: area.areaName?.[0]?.value || '',
        });
      } catch {
        // 离线或接口失败时保持上一次数据。
      }
    }

    fetchWeather();
    const timer = setInterval(fetchWeather, WEATHER_INTERVAL_MS);

    return () => {
      cancelled = true;
      controller.abort();
      clearInterval(timer);
    };
  }, [showWeather]);

  useEffect(() => {
    if (!showBattery) {
      setBattery(null);
      return undefined;
    }

    let cancelled = false;
    let cleanup = null;

    async function updateBattery() {
      try {
        if (!navigator.getBattery) {
          setBattery(null);
          return;
        }

        const manager = await navigator.getBattery();
        if (cancelled) return;

        const sync = () => {
          setBattery({
            level: Math.round(manager.level * 100),
            charging: manager.charging,
          });
        };

        sync();
        manager.addEventListener('levelchange', sync);
        manager.addEventListener('chargingchange', sync);
        cleanup = () => {
          manager.removeEventListener('levelchange', sync);
          manager.removeEventListener('chargingchange', sync);
        };
      } catch {
        if (!cancelled) setBattery(null);
      }
    }

    updateBattery();

    return () => {
      cancelled = true;
      if (cleanup) cleanup();
    };
  }, [showBattery]);

  return { weather, battery, quote };
}
