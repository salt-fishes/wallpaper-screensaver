import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useConfig } from '../hooks/useConfig';
import ScreensaverView from '../screensaver/ScreensaverView';
import { genKenBurns } from '../screensaver/screensaverUtils';

const PREVIEW_MAX_INTERVAL_SECONDS = 8;

export default function PreviewBox() {
  const { config, setConfig } = useConfig();
  const [files, setFiles] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [time, setTime] = useState(new Date());
  const [frontSrc, setFrontSrc] = useState('');
  const [backSrc, setBackSrc] = useState('');
  const [showFront, setShowFront] = useState(true);
  const [frontKB, setFrontKB] = useState(null);
  const [backKB, setBackKB] = useState(null);
  const [screenSize, setScreenSize] = useState({ width: 1920, height: 1080, ratio: 16 / 9 });
  const [previewScale, setPreviewScale] = useState(1);
  const [isDragging, setIsDragging] = useState(false);
  const [dragPos, setDragPos] = useState(null);

  const switchTimerRef = useRef(null);
  const videoErrorTimerRef = useRef(null);
  const videoRef = useRef(null);
  const scanRequestRef = useRef(0);
  const dragStartRef = useRef({ x: 0, y: 0, cx: 0, cy: 0, align: 'center' });
  const previewRef = useRef(null);
  const currentIndexRef = useRef(0);
  const filesRef = useRef([]);
  const showFrontRef = useRef(true);
  const configRef = useRef(config);

  useEffect(() => {
    configRef.current = config;
  }, [config]);

  useEffect(() => {
    currentIndexRef.current = currentIndex;
  }, [currentIndex]);
  useEffect(() => {
    filesRef.current = files;
  }, [files]);
  useEffect(() => {
    showFrontRef.current = showFront;
  }, [showFront]);

  const wallpaperSourceKey = useMemo(() => {
    if (!config) return '';
    return JSON.stringify({
      path: config.wallpaperPath,
      imgs: (config.extraImages || []).slice().sort(),
      vids: (config.extraVideos || []).slice().sort(),
    });
  }, [config?.wallpaperPath, config?.extraImages, config?.extraVideos]);

  // Scan wallpaper files
  useEffect(() => {
    let cancelled = false;
    const requestId = ++scanRequestRef.current;

    async function scan() {
      try {
        const result = await window.electronAPI.wallpaper.scan();
        if (cancelled || requestId !== scanRequestRef.current) return;

        if (!Array.isArray(result) || result.length === 0) {
          setFiles([]);
          setFrontSrc('');
          setBackSrc('');
          setFrontKB(null);
          setBackKB(null);
          return;
        }

        setFiles(result);
        setCurrentIndex(0);
        const first = result[0];
        if (first?.type === 'image') {
          setFrontSrc(first.src);
          setBackSrc('');
          setFrontKB(
            genKenBurns(
              configRef.current?.kenBurnsSpeed,
              Math.min(configRef.current?.switchInterval || 30, PREVIEW_MAX_INTERVAL_SECONDS),
              configRef.current?.imageFit
            )
          );
        } else {
          setFrontSrc('');
          setBackSrc('');
          setFrontKB(null);
          setBackKB(null);
        }
      } catch {
        if (!cancelled) setFiles([]);
      }
    }

    scan();
    return () => {
      cancelled = true;
    };
  }, [wallpaperSourceKey]);

  // Clock tick
  useEffect(() => {
    const timer = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Get screen size
  useEffect(() => {
    window.electronAPI
      ?.getScreenSize?.()
      .then((info) => {
        if (info?.width && info?.height) {
          setScreenSize({ width: info.width, height: info.height, ratio: info.width / info.height });
        }
      })
      .catch(() => {});
  }, []);

  const currentFile = files[currentIndex] || null;

  const goNext = useCallback(() => {
    const list = filesRef.current;
    if (list.length === 0) return;

    const nextIndex = (currentIndexRef.current + 1) % list.length;
    const nextFile = list[nextIndex];
    const sf = showFrontRef.current;

    setCurrentIndex(nextIndex);

    if (nextFile?.type === 'image') {
      const kb = genKenBurns(
        configRef.current?.kenBurnsSpeed,
        Math.min(configRef.current?.switchInterval || 30, PREVIEW_MAX_INTERVAL_SECONDS),
        configRef.current?.imageFit
      );
      if (sf) {
        setBackSrc(nextFile.src);
        setBackKB(kb);
      } else {
        setFrontSrc(nextFile.src);
        setFrontKB(kb);
      }
      setShowFront((prev) => !prev);
    } else if (nextFile?.type === 'video') {
      setFrontSrc('');
      setBackSrc('');
      setFrontKB(null);
      setBackKB(null);
    }
  }, []);

  // Image auto-switch (shorter interval for preview)
  useEffect(() => {
    if (switchTimerRef.current) {
      clearInterval(switchTimerRef.current);
      switchTimerRef.current = null;
    }
    if (!currentFile || currentFile.type !== 'image') return undefined;

    const interval = Math.min(
      (config?.switchInterval || 30) * 1000,
      PREVIEW_MAX_INTERVAL_SECONDS * 1000
    );
    switchTimerRef.current = setInterval(goNext, interval);

    return () => {
      if (switchTimerRef.current) clearInterval(switchTimerRef.current);
    };
  }, [currentFile, config?.switchInterval, goNext]);

  // Video volume
  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.volume = (config?.volume || 0) / 100;
    }
  }, [currentIndex, config?.volume]);

  const handleVideoEnded = useCallback(() => {
    if (configRef.current?.videoBehavior !== 'loop') {
      goNext();
    }
  }, [goNext]);

  const handleVideoError = useCallback(() => {
    if (videoErrorTimerRef.current) return;
    videoErrorTimerRef.current = setTimeout(() => {
      videoErrorTimerRef.current = null;
      goNext();
    }, 800);
  }, [goNext]);

  useEffect(() => {
    return () => {
      if (videoErrorTimerRef.current) clearTimeout(videoErrorTimerRef.current);
    };
  }, []);

  // ---- Drag handlers for clock position ----
  const handleDragStart = useCallback(
    (event) => {
      event.preventDefault();
      event.stopPropagation();
      const pos = config?.clockPosition || { x: 0.5, y: 0.5 };
      dragStartRef.current = {
        x: event.clientX,
        y: event.clientY,
        cx: pos.x,
        cy: pos.y,
        align: config?.clockAlign || 'center',
      };
      setDragPos(pos);
      setIsDragging(true);
    },
    [config?.clockPosition, config?.clockAlign]
  );

  useEffect(() => {
    if (!isDragging) return undefined;

    const handleMove = (event) => {
      if (!previewRef.current) return;
      const previewRect = previewRef.current.getBoundingClientRect();
      const start = dragStartRef.current;
      const dx = (event.clientX - start.x) / previewRect.width;
      const dy = (event.clientY - start.y) / previewRect.height;
      setDragPos({
        x: Math.max(0, Math.min(1, start.cx + dx)),
        y: Math.max(0, Math.min(1, start.cy + dy)),
      });
    };

    const handleUp = (event) => {
      if (!previewRef.current) {
        setIsDragging(false);
        return;
      }
      const previewRect = previewRef.current.getBoundingClientRect();
      const start = dragStartRef.current;
      const dx = (event.clientX - start.x) / previewRect.width;
      const dy = (event.clientY - start.y) / previewRect.height;
      const newX = Math.max(0, Math.min(1, start.cx + dx));
      const newY = Math.max(0, Math.min(1, start.cy + dy));
      setConfig('clockPosition', { x: newX, y: newY });
      setIsDragging(false);
    };

    window.addEventListener('mousemove', handleMove);
    window.addEventListener('mouseup', handleUp);
    return () => {
      window.removeEventListener('mousemove', handleMove);
      window.removeEventListener('mouseup', handleUp);
    };
  }, [isDragging, setConfig]);

  // Clear the local drag override once the saved position comes back from config.
  useEffect(() => {
    if (!isDragging) setDragPos(null);
  }, [config?.clockPosition?.x, config?.clockPosition?.y]);

  const hasFiles = files.length > 0;

  // Calculate preview scale factor
  useLayoutEffect(() => {
    function updateScale() {
      if (!previewRef.current || !screenSize.width) return;
      const previewWidth = previewRef.current.clientWidth;
      setPreviewScale(previewWidth / screenSize.width);
    }
    updateScale();
    const observer = new ResizeObserver(updateScale);
    if (previewRef.current) observer.observe(previewRef.current);
    return () => observer.disconnect();
  }, [screenSize, hasFiles]);

  if (!hasFiles) {
    return (
      <div className="preview-box preview-empty">
        <div className="preview-empty-text">选择壁纸文件夹后在此预览效果</div>
      </div>
    );
  }

  const activeSrc = showFront ? frontSrc : backSrc;

  return (
    <div className="preview-box" style={{ aspectRatio: `${screenSize.ratio}` }} ref={previewRef}>
      <div
        className="preview-virtual-screen"
        style={{
          width: `${screenSize.width}px`,
          height: `${screenSize.height}px`,
          transform: `scale(${previewScale})`,
        }}
      >
        <ScreensaverView
          config={config}
          time={time}
          currentFile={currentFile}
          activeSrc={activeSrc}
          frontSrc={frontSrc}
          backSrc={backSrc}
          showFront={showFront}
          frontKB={frontKB}
          backKB={backKB}
          videoRef={videoRef}
          onVideoEnded={handleVideoEnded}
          onVideoError={handleVideoError}
          onClockMouseDown={handleDragStart}
          positionOverride={dragPos}
          dragging={isDragging}
        />
      </div>
    </div>
  );
}
