import * as lunar from 'lunar-javascript';

const Solar = lunar.Solar || lunar.default?.Solar;

export function shuffleArray(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// 把时间拆成主数字 / 秒 / 午别，主题可以分别排版。
export function formatTimeParts(date, format24h, showSeconds) {
  let h = date.getHours();
  let suffix = '';
  if (!format24h) {
    suffix = h >= 12 ? 'PM' : 'AM';
    h = h % 12 || 12;
  }
  const hStr = String(h).padStart(2, '0');
  const m = String(date.getMinutes()).padStart(2, '0');
  const s = String(date.getSeconds()).padStart(2, '0');
  return {
    main: `${hStr}:${m}`,
    seconds: showSeconds ? `:${s}` : '',
    suffix,
  };
}

export function formatTime(date, format24h, showSeconds) {
  const { main, seconds, suffix } = formatTimeParts(date, format24h, showSeconds);
  return `${main}${seconds}${suffix ? ` ${suffix}` : ''}`;
}

export function formatDate(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  const weekdays = ['日', '一', '二', '三', '四', '五', '六'];
  const w = weekdays[date.getDay()];
  return `${y}年${m}月${d}日 星期${w}`;
}

// 计算倒计时（返回天数）
export function calcCountdown(targetDate) {
  const now = new Date();
  const target = new Date(targetDate);
  target.setHours(0, 0, 0, 0);
  now.setHours(0, 0, 0, 0);
  return Math.round((target - now) / 86400000);
}

let lunarCacheKey = '';
let lunarCacheValue = '';

export function getLunarInfo(date) {
  if (!Solar) return '';

  const key = `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`;
  if (key === lunarCacheKey) return lunarCacheValue;

  try {
    const solar = Solar.fromDate(date);
    const lunarDate = solar.getLunar();
    let result = `农历${lunarDate.getMonthInChinese()}月${lunarDate.getDayInChinese()}`;

    const jieQi = lunarDate.getCurrentJieQi();
    if (jieQi) result += ` ${jieQi.getName()}`;

    const festivals = lunarDate.getFestivals();
    if (festivals && festivals.length > 0) result += ` ${festivals[0]}`;

    lunarCacheKey = key;
    lunarCacheValue = result;
    return result;
  } catch {
    lunarCacheKey = key;
    lunarCacheValue = '';
    return '';
  }
}

// 生成随机 Ken Burns 动画参数
// speed: 10-100，映射为 2%-12% 的缩放幅度
// imageFit: cover 时才会平移；contain/stretch 降级为纯缩放，避免露出黑边
//
// 安全性：CSS 使用 translate3d(...) scale(...)，平移不会被缩放放大。
// 平移上限由动画过程中的最小缩放（startScale）计算，保证任何方向都不露边。
export function genKenBurns(speed, switchIntervalSec, imageFit = 'cover') {
  const s = Math.min(100, Math.max(10, Number(speed) || 45));
  const interval = Math.max(1, Number(switchIntervalSec) || 30);

  // 2% ~ 12%，默认克制
  const amplitude = 0.02 + ((s - 10) / 90) * 0.10;
  const startScale = 1 + amplitude * 0.35;
  const endScale = 1 + amplitude;

  // 动画在切换前 1 秒结束，forwards 保持最终状态，避免回弹。
  const duration = Math.max(4, interval - 1);

  // 只有 cover 才平移；平移随缩放一起增长，任何时刻都留在安全边距内。
  const canPan = !imageFit || imageFit === 'cover';
  const startLimit = ((startScale - 1) / 2) * 100;
  const endLimit = ((endScale - 1) / 2) * 100;
  const reach = 0.75;
  const startPan = canPan ? startLimit * reach : 0;
  const endPan = canPan ? endLimit * reach : 0;

  // 8 个方向，起点在一侧、终点在另一侧，形成缓慢推移。
  const direction = Math.floor(Math.random() * 8);
  const angle = (direction * Math.PI) / 4;
  const dx = Math.cos(angle);
  const dy = Math.sin(angle);

  const tx = -dx * startPan;
  const ty = -dy * startPan;
  const ttx = dx * endPan;
  const tty = dy * endPan;

  return {
    sx: startScale,
    sy: startScale,
    ex: endScale,
    ey: endScale,
    tx: `${tx.toFixed(3)}%`,
    ty: `${ty.toFixed(3)}%`,
    ttx: `${ttx.toFixed(3)}%`,
    tty: `${tty.toFixed(3)}%`,
    duration,
    amplitude,
    safePan: endPan,
  };
}

// ========== 自动配色：图像采样与对比度 ==========

const IMAGE_CACHE_LIMIT = 4;
const imageCache = new Map();

function clamp01(value) {
  return Math.min(1, Math.max(0, value));
}

export function srgbToLinear(channel) {
  const c = channel / 255;
  return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}

export function relativeLuminance(r, g, b) {
  return 0.2126 * srgbToLinear(r) + 0.7152 * srgbToLinear(g) + 0.0722 * srgbToLinear(b);
}

export function contrastRatio(luminanceA, luminanceB) {
  const high = Math.max(luminanceA, luminanceB);
  const low = Math.min(luminanceA, luminanceB);
  return (high + 0.05) / (low + 0.05);
}

function loadImage(src) {
  if (imageCache.has(src)) return imageCache.get(src);

  const promise = new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => {
      imageCache.delete(src);
      reject(new Error('image load failed'));
    };
    img.src = src;
  });

  imageCache.set(src, promise);
  if (imageCache.size > IMAGE_CACHE_LIMIT) {
    const oldest = imageCache.keys().next().value;
    if (oldest !== src) imageCache.delete(oldest);
  }
  return promise;
}

// 把屏幕上的归一化区域映射到图片源像素，考虑 cover / contain / stretch。
function mapRegionToSource(region, viewport, sourceWidth, sourceHeight, fit) {
  const width = Math.max(1, viewport?.width || 1920);
  const height = Math.max(1, viewport?.height || 1080);
  const srcW = Math.max(1, sourceWidth);
  const srcH = Math.max(1, sourceHeight);

  const rx = (region.x - region.w / 2) * width;
  const ry = (region.y - region.h / 2) * height;
  const rw = Math.max(1, region.w * width);
  const rh = Math.max(1, region.h * height);

  let dispW;
  let dispH;
  let dispX;
  let dispY;

  if (fit === 'stretch') {
    dispW = width;
    dispH = height;
    dispX = 0;
    dispY = 0;
  } else {
    const scale = fit === 'contain'
      ? Math.min(width / srcW, height / srcH)
      : Math.max(width / srcW, height / srcH);
    dispW = srcW * scale;
    dispH = srcH * scale;
    dispX = (width - dispW) / 2;
    dispY = (height - dispH) / 2;
  }

  const ix = Math.max(rx, dispX);
  const iy = Math.max(ry, dispY);
  const ix2 = Math.min(rx + rw, dispX + dispW);
  const iy2 = Math.min(ry + rh, dispY + dispH);
  const iw = ix2 - ix;
  const ih = iy2 - iy;

  if (iw <= 0 || ih <= 0) {
    return { outside: true, coverage: 0 };
  }

  const coverage = (iw * ih) / (rw * rh);
  let sx;
  let sy;
  let sw;
  let sh;

  if (fit === 'stretch') {
    sx = (ix / width) * srcW;
    sy = (iy / height) * srcH;
    sw = (iw / width) * srcW;
    sh = (ih / height) * srcH;
  } else {
    const scale = dispW / srcW;
    sx = (ix - dispX) / scale;
    sy = (iy - dispY) / scale;
    sw = iw / scale;
    sh = ih / scale;
  }

  return {
    sx: Math.max(0, Math.min(srcW - 1, sx)),
    sy: Math.max(0, Math.min(srcH - 1, sy)),
    sw: Math.max(1, Math.min(srcW, sw)),
    sh: Math.max(1, Math.min(srcH, sh)),
    coverage: clamp01(coverage),
  };
}

function computeStats(data, width, height, options = {}) {
  const count = width * height;
  const lums = new Float32Array(count);
  const rgbs = new Uint8ClampedArray(count * 3);
  const vignetteStrength = options.vignetteStrength || 0;
  const region = options.region || { x: 0.5, y: 0.5, w: 0.3, h: 0.25 };
  const coverage = options.coverage ?? 1;

  let sumR = 0;
  let sumG = 0;
  let sumB = 0;
  let sumLum = 0;

  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const pixel = y * width + x;
      const offset = pixel * 4;
      let r = data[offset];
      let g = data[offset + 1];
      let b = data[offset + 2];

      if (vignetteStrength > 0) {
        const u = region.x - region.w / 2 + ((x + 0.5) / width) * region.w;
        const v = region.y - region.h / 2 + ((y + 0.5) / height) * region.h;
        const distance = Math.hypot(u - 0.5, v - 0.5) / 0.7071;
        const t = clamp01((distance - 0.5) / 0.5);
        const factor = 1 - vignetteStrength * t;
        r *= factor;
        g *= factor;
        b *= factor;
      }

      const rgbOffset = pixel * 3;
      rgbs[rgbOffset] = r;
      rgbs[rgbOffset + 1] = g;
      rgbs[rgbOffset + 2] = b;

      const lum = relativeLuminance(r, g, b);
      lums[pixel] = lum;
      sumR += r;
      sumG += g;
      sumB += b;
      sumLum += lum;
    }
  }

  // cover 总是铺满；contain 的黑边按缺失比例计入采样，避免只看到图片中间。
  const blackCount = coverage >= 0.999
    ? 0
    : Math.round((count * (1 - coverage)) / Math.max(0.05, coverage));
  const totalCount = count + blackCount;

  const indices = Array.from({ length: count }, (_, index) => index);
  indices.sort((a, b) => lums[a] - lums[b]);

  const at = (percentile) => {
    const index = Math.min(totalCount - 1, Math.max(0, Math.floor(percentile * (totalCount - 1))));
    if (index < blackCount) {
      return { luminance: 0, rgb: [0, 0, 0] };
    }
    const pixel = indices[index - blackCount];
    return {
      luminance: lums[pixel],
      rgb: [rgbs[pixel * 3], rgbs[pixel * 3 + 1], rgbs[pixel * 3 + 2]],
    };
  };

  const p10 = at(0.1);
  const p50 = at(0.5);
  const p90 = at(0.9);

  return {
    p10: p10.luminance,
    p50: p50.luminance,
    p90: p90.luminance,
    p10Rgb: p10.rgb,
    p50Rgb: p50.rgb,
    p90Rgb: p90.rgb,
    meanLuminance: sumLum / totalCount,
    meanRgb: [sumR / totalCount, sumG / totalCount, sumB / totalCount],
    coverage,
    sampleCount: totalCount,
  };
}

const BLACK_STATS = {
  p10: 0,
  p50: 0,
  p90: 0,
  p10Rgb: [0, 0, 0],
  p50Rgb: [0, 0, 0],
  p90Rgb: [0, 0, 0],
  meanLuminance: 0,
  meanRgb: [0, 0, 0],
  coverage: 0,
  sampleCount: 0,
};

function collectSample(source, mapping, region, viewport, filterCss, vignetteStrength) {  const sampleWidth = Math.max(24, Math.min(128, Math.round((region.w * viewport.width) / 4)));
  const sampleHeight = Math.max(
    16,
    Math.min(128, Math.round((sampleWidth * region.h * viewport.height) / Math.max(1, region.w * viewport.width)))
  );

  const canvas = document.createElement('canvas');
  canvas.width = sampleWidth;
  canvas.height = sampleHeight;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return null;

  if (filterCss && filterCss !== 'none') {
    ctx.filter = filterCss;
  }
  ctx.drawImage(source, mapping.sx, mapping.sy, mapping.sw, mapping.sh, 0, 0, sampleWidth, sampleHeight);

  const imageData = ctx.getImageData(0, 0, sampleWidth, sampleHeight);
  return computeStats(imageData.data, sampleWidth, sampleHeight, {
    region,
    coverage: mapping.coverage,
    vignetteStrength,
  });
}

// 分析图片在时钟区域的实际背景。
// options: { viewport, fit, filterCss, vignetteStrength }
export async function analyzeImageBrightness(src, region, options = {}) {
  const viewport = options.viewport || { width: 1920, height: 1080 };
  const normalizedRegion = {
    x: clamp01(region?.x ?? 0.5),
    y: clamp01(region?.y ?? 0.5),
    w: Math.min(1, Math.max(0.02, region?.w ?? 0.3)),
    h: Math.min(1, Math.max(0.02, region?.h ?? 0.25)),
  };

  try {
    const image = await loadImage(src);
    const mapping = mapRegionToSource(
      normalizedRegion,
      viewport,
      image.naturalWidth,
      image.naturalHeight,
      options.fit || 'cover'
    );
    if (mapping.outside) return { ...BLACK_STATS };
    return collectSample(
      image,
      mapping,
      normalizedRegion,
      viewport,
      options.filterCss,
      options.vignetteStrength || 0
    );
  } catch {
    return null;
  }
}

// 视频抽帧：画面始终按 cover 铺满屏幕。
export function analyzeVideoBrightness(video, region, options = {}) {
  if (!video || video.readyState < 2 || !video.videoWidth || !video.videoHeight) return null;

  const viewport = options.viewport || { width: 1920, height: 1080 };
  const normalizedRegion = {
    x: clamp01(region?.x ?? 0.5),
    y: clamp01(region?.y ?? 0.5),
    w: Math.min(1, Math.max(0.02, region?.w ?? 0.3)),
    h: Math.min(1, Math.max(0.02, region?.h ?? 0.25)),
  };

  try {
    const mapping = mapRegionToSource(
      normalizedRegion,
      viewport,
      video.videoWidth,
      video.videoHeight,
      'cover'
    );
    if (mapping.outside) return { ...BLACK_STATS };
    return collectSample(
      video,
      mapping,
      normalizedRegion,
      viewport,
      options.filterCss,
      options.vignetteStrength || 0
    );
  } catch {
    return null;
  }
}

export const WEATHER_ICONS = {
  Clear: '☀️',
  Sunny: '☀️',
  'Partly cloudy': '⛅',
  Cloudy: '☁️',
  Overcast: '🌥️',
  Mist: '🌫️',
  Fog: '🌫️',
  'Light rain': '🌦️',
  Rain: '🌧️',
  'Heavy rain': '⛈️',
  Snow: '🌨️',
  Thunderstorm: '⛈️',
};
