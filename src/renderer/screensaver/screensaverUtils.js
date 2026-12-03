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

export function formatTime(date, format24h, showSeconds) {
  let h = date.getHours();
  let ampm = '';
  if (!format24h) {
    ampm = h >= 12 ? ' PM' : ' AM';
    h = h % 12 || 12;
  }
  const hStr = String(h).padStart(2, '0');
  const m = String(date.getMinutes()).padStart(2, '0');
  const s = String(date.getSeconds()).padStart(2, '0');
  return showSeconds ? `${hStr}:${m}:${s}${ampm}` : `${hStr}:${m}${ampm}`;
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

// 分析图片在时钟区域的亮度
export function analyzeImageBrightness(src, region) {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        const scale = 50;
        const imgRatio = img.naturalHeight / img.naturalWidth;
        const cw = scale;
        const ch = Math.max(1, Math.round(scale * imgRatio));
        canvas.width = cw;
        canvas.height = ch;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, cw, ch);

        const cx = region ? region.x : 0.5;
        const cy = region ? region.y : 0.5;
        const regionW = Math.max(1, Math.round(cw * 0.3));
        const regionH = Math.max(1, Math.round(ch * 0.25));
        const sx = Math.max(0, Math.min(cw - regionW, Math.round(cx * cw - regionW / 2)));
        const sy = Math.max(0, Math.min(ch - regionH, Math.round(cy * ch - regionH / 2)));

        const data = ctx.getImageData(sx, sy, regionW, regionH).data;
        let total = 0;
        for (let i = 0; i < data.length; i += 4) {
          total += 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
        }
        const brightness = total / (data.length / 4);
        resolve({ isDark: brightness < 128, brightness });
      } catch {
        resolve({ isDark: true, brightness: 0 });
      }
    };
    img.onerror = () => resolve({ isDark: true, brightness: 0 });
    img.src = src;
  });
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
