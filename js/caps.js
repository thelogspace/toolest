// What the device can do for the tools that need it: support, and the browser's permission state.
// Nothing here asks for a permission: tools ask when they are used (sensors and GPS on arrival, camera and mic on their button).
import { NEEDS } from './registry.js';

export const CAPS = {
  cam: { name: 'Kamera', say: 'kamera gerekir', icon: 'cam', perm: 'camera' },
  mic: { name: 'Mikrofon', say: 'mikrofon gerekir', icon: 'mic', perm: 'microphone' },
  gps: { name: 'Konum (GPS)', say: 'konum (GPS) gerekir', icon: 'pin', perm: 'geolocation' },
  motion: { name: 'Hareket sensörleri', say: 'hareket sensörü gerekir', icon: 'motion', perm: null },
  battery: { name: 'Pil bilgisi', say: 'pil bilgisi gerekir', icon: 'battery', perm: null },
};
export const CAP_ORDER = Object.keys(NEEDS);

const touch = () => (navigator.maxTouchPoints || 0) > 0 || matchMedia('(pointer: coarse)').matches;
const iosMotion = () => typeof window.DeviceOrientationEvent?.requestPermission === 'function';

// { ok: true | false | null (cannot tell), why }
export function support(cap) {
  switch (cap) {
    case 'cam': case 'mic':
      if (!window.isSecureContext) return { ok: false, why: 'Güvenli bağlantı (HTTPS) gerekir.' };
      return navigator.mediaDevices?.getUserMedia ? { ok: true } : { ok: false, why: 'Bu tarayıcı kamera ve mikrofona erişim vermiyor.' };
    case 'gps': return 'geolocation' in navigator ? { ok: true } : { ok: false, why: 'Bu tarayıcıda konum servisi yok.' };
    case 'motion':
      if (!('DeviceOrientationEvent' in window) && !('DeviceMotionEvent' in window)) return { ok: false, why: 'Bu tarayıcı hareket sensörlerini desteklemiyor.' };
      return touch() ? { ok: true } : { ok: null, why: 'Bilgisayarlarda bu sensörler genellikle yoktur.' };
    case 'battery': return 'getBattery' in navigator ? { ok: true } : { ok: false, why: 'Bu tarayıcı pil bilgisini paylaşmıyor (iPhone, iPad ve Firefox).' };
  }
  return { ok: null };
}

// 'granted' | 'denied' | 'prompt' | 'none' (no permission needed) | null (the browser does not say)
export async function permission(cap) {
  if (cap === 'battery') return 'none';
  if (cap === 'motion') return iosMotion() ? 'prompt' : 'none';
  const name = CAPS[cap] && CAPS[cap].perm;
  try { return (await navigator.permissions.query({ name })).state; } catch { return null; }
}

export const PERM_TEXT = {
  granted: 'İzin verildi',
  denied: 'Engellendi: tarayıcının site ayarlarından açabilirsin',
  prompt: 'Araç ilk kullanıldığında sorulur',
  none: 'İzin gerekmez',
};

// the badge a library tile shows: the first thing the tool cannot do without
export const mainNeed = t => (t.needs || []).find(n => n.need) || null;
