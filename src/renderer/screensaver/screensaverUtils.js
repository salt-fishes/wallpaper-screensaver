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
// speed: 10-100，数值越大运动幅度越明显
export function genKenBurns(speed, switchIntervalSec) {
  const s = Number(speed) || 40;
  const interval = Math.max(1, Number(switchIntervalSec) || 30);
  // 动画周期略小于切换间隔，确保每张图能看到完整动画往返。
  const cycle = Math.max(4, interval * 0.9);
  const minScale = 1.0 + s * 0.001; // 1.01 ~ 1.10
  const maxScale = 1.0 + s * 0.0025; // 1.025 ~ 1.25
  const translate = s * 0.06; // 0.6% ~ 6%
  const t = translate.toFixed(1) + '%';

  const directions = [
    { sx: minScale, sy: minScale, ex: maxScale, ey: maxScale, tx: '0%', ty: '0%', ttx: `-${t}`, tty: `-${t}` },
    { sx: maxScale, sy: maxScale, ex: minScale, ey: minScale, tx: `-${t}`, ty: `-${t}`, ttx: '0%', tty: '0%' },
    { sx: minScale * 1.02, sy: minScale * 1.02, ex: maxScale * 1.02, ey: maxScale * 1.02, tx: `-${t}`, ty: t, ttx: `-${translate * 2}%`, tty: '0%' },
    { sx: maxScale, sy: maxScale * 0.98, ex: minScale, ey: minScale * 1.02, tx: t, ty: `-${t}`, ttx: '0%', tty: '0%' },
    { sx: minScale * 1.03, sy: minScale, ex: maxScale * 1.03, ey: maxScale, tx: t, ty: t, ttx: '0%', tty: `-${translate * 2}%` },
    { sx: maxScale * 0.98, sy: maxScale, ex: minScale * 1.02, ey: minScale, tx: `-${t}`, ty: `-${t}`, ttx: t, tty: t },
  ];
  const d = directions[Math.floor(Math.random() * directions.length)];
  return { ...d, duration: cycle };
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
