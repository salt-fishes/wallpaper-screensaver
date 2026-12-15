import { useCallback, useEffect, useRef, useState } from 'react';
import { useConfig } from '../hooks/useConfig';
import ScreensaverView from './ScreensaverView';
import { genKenBurns, shuffleArray } from './screensaverUtils';
import { desktop } from '../desktop';

export default function ScreensaverApp() {
  const { config } = useConfig();
  const [files, setFiles] = useState([]);
  const [playlist, setPlaylist] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [time, setTime] = useState(new Date());

  // Crossfade: two image layers
  const [frontSrc, setFrontSrc] = useState('');
  const [backSrc, setBackSrc] = useState('');
  const [showFront, setShowFront] = useState(true);

  // Ken Burns: per-image random animation params
  const [frontKB, setFrontKB] = useState(null);
  const [backKB, setBackKB] = useState(null);

  const lastMousePos = useRef(null);
  const switchTimerRef = useRef(null);
  const videoErrorTimerRef = useRef(null);
  const videoRef = useRef(null);
  const currentIndexRef = useRef(0);
  const playlistRef = useRef([]);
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
    playlistRef.current = playlist;
  }, [playlist]);
  useEffect(() => {
    filesRef.current = files;
  }, [files]);
  useEffect(() => {
    showFrontRef.current = showFront;
  }, [showFront]);

  // Scan wallpaper files on mount
  useEffect(() => {
    let cancelled = false;

    async function scan() {
      try {
        const result = await desktop.wallpaper.scan();
        if (cancelled || !Array.isArray(result) || result.length === 0) return;

        const shuffled = shuffleArray(result);
        setFiles(result);
        setPlaylist(shuffled);
        setCurrentIndex(0);

        const first = shuffled[0];
        if (first?.type === 'image') {
          setFrontSrc(first.src);
          setFrontKB(genKenBurns(configRef.current?.kenBurnsSpeed, configRef.current?.switchInterval, configRef.current?.imageFit));
        }
      } catch {
        // 扫描失败时保持黑屏，用户移动鼠标即可退出。
      }
    }

    scan();
    return () => {
      cancelled = true;
    };
  }, []);

  // Clock tick
  useEffect(() => {
    const timer = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  // User activity detection
  useEffect(() => {
    const handleMouseMove = (event) => {
      if (!lastMousePos.current) {
        lastMousePos.current = { x: event.clientX, y: event.clientY };
        return;
      }
      const dx = event.clientX - lastMousePos.current.x;
      const dy = event.clientY - lastMousePos.current.y;
      if (Math.sqrt(dx * dx + dy * dy) > 5) {
        desktop.sendUserActivity();
      }
      lastMousePos.current = { x: event.clientX, y: event.clientY };
    };

    const handleKeyDown = () => {
      desktop.sendUserActivity();
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const currentFile = playlist[currentIndex] || null;

  // Go to next wallpaper
  const goNext = useCallback(() => {
    const pl = playlistRef.current;
    if (pl.length === 0) return;

    const ci = currentIndexRef.current;
    const sf = showFrontRef.current;
    const cfg = configRef.current || {};
    const nextIndex = ci + 1;

    let nextFile;
    if (nextIndex >= pl.length) {
      const reshuffled = shuffleArray(filesRef.current);
      setPlaylist(reshuffled);
      setCurrentIndex(0);
      nextFile = reshuffled[0];
    } else {
      setCurrentIndex(nextIndex);
      nextFile = pl[nextIndex];
    }

    if (nextFile?.type === 'image') {
      const kb = genKenBurns(cfg.kenBurnsSpeed, cfg.switchInterval, cfg.imageFit);
      if (sf) {
        setBackSrc(nextFile.src);
        setBackKB(kb);
      } else {
        setFrontSrc(nextFile.src);
        setFrontKB(kb);
      }
      setShowFront((prev) => !prev);
    } else if (nextFile?.type === 'video') {
      // Clear stale image sources when switching to video.
      setFrontSrc('');
      setBackSrc('');
      setFrontKB(null);
      setBackKB(null);
    }
  }, []);

  // Image auto-switch timer
  useEffect(() => {
    if (switchTimerRef.current) {
      clearInterval(switchTimerRef.current);
      switchTimerRef.current = null;
    }

    if (!currentFile || currentFile.type !== 'image' || !config) return undefined;

    const interval = (config.switchInterval || 30) * 1000;
    switchTimerRef.current = setInterval(goNext, interval);

    return () => {
      if (switchTimerRef.current) clearInterval(switchTimerRef.current);
    };
  }, [currentIndex, currentFile, config?.switchInterval, goNext]);

  // Video volume sync
  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.volume = (config?.volume || 0) / 100;
    }
  }, [currentFile, config?.volume]);

  const handleVideoEnded = useCallback(() => {
    if (configRef.current?.videoBehavior !== 'loop') {
      goNext();
    }
  }, [goNext]);

  const handleVideoError = useCallback(() => {
    if (videoErrorTimerRef.current) return;
    // 不支持的容器/编码：延迟后跳到下一个，避免立刻形成紧凑循环。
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

  if (!config || playlist.length === 0) {
    return <div className="screensaver-app screensaver-empty" />;
  }

  const activeSrc = showFront ? frontSrc : backSrc;

  return (
    <div className="screensaver-app">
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
      />
    </div>
  );
}
