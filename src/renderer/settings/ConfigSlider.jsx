import { useEffect, useRef, useState } from 'react';

const COMMIT_DELAY_MS = 120;

/**
 * Range slider that keeps a local value while dragging and commits the write
 * shortly after the user stops moving. This avoids writing electron-store and
 * spawning registry/process work for every pixel of a drag.
 */
export default function ConfigSlider({
  value,
  min = 0,
  max = 100,
  step = 1,
  onChange,
  className = 'macos-slider',
  ...rest
}) {
  const [local, setLocal] = useState(value ?? min);
  const timerRef = useRef(null);
  const latestRef = useRef(value ?? min);
  const onChangeRef = useRef(onChange);

  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  useEffect(() => {
    const next = value ?? min;
    setLocal(next);
    latestRef.current = next;
  }, [value, min]);

  const commit = (next) => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    onChangeRef.current?.(next);
  };

  const scheduleCommit = (next) => {
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      timerRef.current = null;
      onChangeRef.current?.(next);
    }, COMMIT_DELAY_MS);
  };

  const handleChange = (event) => {
    const next = Number(event.target.value);
    setLocal(next);
    latestRef.current = next;
    scheduleCommit(next);
  };

  const flush = () => {
    if (!timerRef.current) return;
    clearTimeout(timerRef.current);
    timerRef.current = null;
    onChangeRef.current?.(latestRef.current);
  };

  useEffect(
    () => () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
        onChangeRef.current?.(latestRef.current);
      }
    },
    []
  );

  return (
    <input
      type="range"
      className={className}
      min={min}
      max={max}
      step={step}
      value={local}
      onChange={handleChange}
      onPointerUp={flush}
      onMouseUp={flush}
      onKeyUp={flush}
      onBlur={flush}
      {...rest}
    />
  );
}
