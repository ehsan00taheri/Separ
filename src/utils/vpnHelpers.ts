import type {
  BatteryMode,
  KillSwitchMode,
  NetworkType,
  VpnProtocol,
  VpnServer,
  VpnSettings,
} from '../types/vpn';

export const PROTOCOL_DETAILS: Record<
  VpnProtocol,
  {
    label: string;
    shortLabel: string;
    encryption: string;
    handshake: string;
    batteryImpact: string;
    antiCensorship: string;
    summary: string;
  }
> = {
  'vless-reality': {
    label: 'VLESS + XTLS-Vision (Reality)',
    shortLabel: 'VLESS Reality',
    encryption: 'X25519 · TLS 1.3 uTLS',
    handshake: '0-RTT / بدون الگوی ثابت',
    batteryImpact: 'کم تا متوسط',
    antiCensorship: 'حداکثری (ضد DPI)',
    summary:
      'تقلید کامل دست‌دهی TLS سایت‌های معتبر بدون نیاز به گواهی جانبی؛ مقاوم در برابر فیلترینگ عمیق.',
  },
  wireguard: {
    label: 'WireGuard + Noise_IKpsk2',
    shortLabel: 'WireGuard',
    encryption: 'ChaCha20-Poly1305 · Curve25519',
    handshake: 'Noise Protocol Framework',
    batteryImpact: 'بسیار کم (بهینه موبایل)',
    antiCensorship: 'متوسط',
    summary:
      'سبک‌ترین پروتکل هسته‌ای با کمترین مصرف باتری و پردازنده، ایده‌آل برای سوئیچ سریع بین وای‌فای و 5G.',
  },
  hysteria2: {
    label: 'Hysteria 2 (QUIC + Brutal)',
    shortLabel: 'Hysteria 2',
    encryption: 'QUIC · TLS 1.3 · Salamander',
    handshake: 'UDP 0-RTT',
    batteryImpact: 'متوسط',
    antiCensorship: 'بسیار بالا (مبهم‌سازی UDP)',
    summary:
      'بهینه‌شده برای شبکه‌های ناپایدار و دارای افت بسته بالا با کنترل ازدحام هوشمند Brutal.',
  },
  'trojan-tls': {
    label: 'Trojan + TLS 1.3',
    shortLabel: 'Trojan TLS',
    encryption: 'AES-256-GCM · ECDHE',
    handshake: 'HTTPS/TLS 1.3 استاندارد',
    batteryImpact: 'متوسط',
    antiCensorship: 'بالا',
    summary:
      'عبور ترافیک در قالب درخواست‌های عادی HTTPS روی پورت ۴۴۳ با پایداری بالا در شبکه‌های سازمانی.',
  },
};

export const DEFAULT_APP_RULES = [
  {
    id: 'app-telegram',
    name: 'تلگرام (Telegram)',
    packageId: 'org.telegram.messenger',
    processName: 'Telegram.exe',
    category: 'social' as const,
    selected: false,
  },
  {
    id: 'app-instagram',
    name: 'اینستاگرام (Instagram)',
    packageId: 'com.instagram.android',
    processName: 'Instagram',
    category: 'social' as const,
    selected: false,
  },
  {
    id: 'app-youtube',
    name: 'یوتیوب (YouTube)',
    packageId: 'com.google.android.youtube',
    processName: 'YouTube',
    category: 'social' as const,
    selected: false,
  },
  {
    id: 'app-whatsapp',
    name: 'واتساپ (WhatsApp)',
    packageId: 'com.whatsapp',
    processName: 'WhatsApp.exe',
    category: 'social' as const,
    selected: false,
  },
  {
    id: 'app-chrome',
    name: 'مرورگر کروم (Chrome)',
    packageId: 'com.android.chrome',
    processName: 'chrome.exe',
    category: 'browser' as const,
    selected: false,
  },
  {
    id: 'app-banking',
    name: 'همراه بانک‌ها و پرداخت (آپ / بلو / ملت)',
    packageId: 'com.samanpr.blu',
    processName: 'BankApp',
    category: 'banking' as const,
    selected: true,
  },
  {
    id: 'app-snapp',
    name: 'اسنپ (Snapp!)',
    packageId: 'cab.snapp.passenger',
    processName: 'Snapp',
    category: 'local' as const,
    selected: true,
  },
  {
    id: 'app-digikala',
    name: 'دیجی‌کالا (Digikala)',
    packageId: 'com.digikala',
    processName: 'Digikala',
    category: 'local' as const,
    selected: true,
  },
  {
    id: 'app-discord',
    name: 'دیسکورد (Discord)',
    packageId: 'com.discord',
    processName: 'Discord.exe',
    category: 'gaming' as const,
    selected: false,
  },
  {
    id: 'app-spotify',
    name: 'اسپاتیفای (Spotify)',
    packageId: 'com.spotify.music',
    processName: 'Spotify.exe',
    category: 'social' as const,
    selected: false,
  },
];

export const DEFAULT_SETTINGS: VpnSettings = {
  theme: 'dark',
  autoConnectQuietServer: true,
  autoSyncConfigs: true,
  syncIntervalHours: 6,
  preferredProtocol: 'auto',
  smartNetworkSwitch: true,
  preferWifiOverCellular: true,
  seamlessRoaming: true,
  batteryMode: 'balanced',
  keepaliveSeconds: 25,
  killSwitchMode: 'strict',
  dnsLeakProtection: true,
  ipv6Block: true,
  webrtcBlock: true,
  routingMode: 'bypass-iran',
  customDns: 'https://1.1.1.1/dns-query',
  mtu: 1420,
  tlsFragmentEnabled: true,
  fragmentLength: '10-30',
  fragmentInterval: '10-20',
  muxEnabled: false,
  bypassDomains: '.ir, localhost, 192.168.0.0/16',
  appSplitMode: 'exclude',
  appRules: DEFAULT_APP_RULES,
};

export function computeServerScore(server: VpnServer, preferredProtocol: VpnProtocol | 'auto'): number {
  const pingWeight = server.pingMs * 0.55;
  const loadWeight = server.loadPercent * 1.45;
  const jitterWeight = server.jitterMs * 1.2;
  const protocolBonus =
    preferredProtocol !== 'auto' && server.protocol === preferredProtocol ? -18 : 0;
  return pingWeight + loadWeight + jitterWeight + protocolBonus;
}

export function pickQuietestServer(
  servers: VpnServer[],
  preferredProtocol: VpnProtocol | 'auto' = 'auto',
): VpnServer | null {
  if (!servers.length) return null;
  const sorted = [...servers].sort(
    (a, b) => computeServerScore(a, preferredProtocol) - computeServerScore(b, preferredProtocol),
  );
  return sorted[0];
}

export function formatBytesCompact(megabytes: number): string {
  if (megabytes < 1024) {
    return `${megabytes.toFixed(1)} MB`;
  }
  return `${(megabytes / 1024).toFixed(2)} GB`;
}

export function formatDuration(totalSeconds: number): string {
  const hrs = Math.floor(totalSeconds / 3600);
  const mins = Math.floor((totalSeconds % 3600) / 60);
  const secs = totalSeconds % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(hrs)}:${pad(mins)}:${pad(secs)}`;
}

export function getBatteryProfileLabel(mode: BatteryMode): {
  title: string;
  keepalive: number;
  probeIntervalSec: number;
  description: string;
} {
  switch (mode) {
    case 'performance':
      return {
        title: 'حداکثر سرعت و پایداری',
        keepalive: 15,
        probeIntervalSec: 30,
        description: 'نگهداری تونل با پالس ۱۵ ثانیه‌ای و تاخیر صفر در بیدار شدن شبکه.',
      };
    case 'eco':
      return {
        title: 'ذخیره پیشرفته باتری',
        keepalive: 60,
        probeIntervalSec: 300,
        description: 'اولویت دادن به رمزنگاری سبک ChaCha20 و توقف تست‌های پس‌زمینه در حالت آماده.',
      };
    case 'balanced':
    default:
      return {
        title: 'متعادل و هوشمند',
        keepalive: 25,
        probeIntervalSec: 120,
        description: 'تنظیم پویای نرخ keepalive بر اساس وضعیت باتری و نوع شبکه فعال.',
      };
  }
}

export function getNetworkLabel(type: NetworkType): string {
  switch (type) {
    case 'wifi':
      return 'Wi-Fi پرسرعت';
    case '5g':
      return 'داده موبایل 5G';
    case '4g':
      return 'داده موبایل 4G/LTE';
    case 'ethernet':
      return 'شبکه سیمی';
  }
}

export function getKillSwitchLabel(mode: KillSwitchMode): string {
  switch (mode) {
    case 'strict':
      return 'سخت‌گیرانه (مسدودسازی کامل خارج از تونل)';
    case 'app':
      return 'هوشمند (قطع ترافیک در زمان افت اتصال)';
    case 'off':
      return 'غیرفعال';
  }
}
