export type VpnProtocol =
  | 'wireguard'
  | 'vless-reality'
  | 'hysteria2'
  | 'trojan-tls';

export type ServerRegion =
  | 'europe'
  | 'asia'
  | 'middle-east'
  | 'north-america';

export type NetworkType = 'wifi' | '5g' | '4g' | 'ethernet';

export type BatteryMode = 'performance' | 'balanced' | 'eco';

export type KillSwitchMode = 'off' | 'app' | 'strict';

export type RoutingMode = 'bypass-iran' | 'global' | 'custom';

export type AppSplitMode = 'all' | 'exclude' | 'include';

export interface AppRuleEntry {
  id: string;
  name: string;
  packageId: string;
  processName: string;
  category: 'social' | 'banking' | 'browser' | 'local' | 'gaming' | 'custom';
  selected: boolean;
}

export type TargetPlatform = 'android' | 'ios' | 'windows' | 'macos' | 'linux';

export interface VpnServer {
  id: string;
  name: string;
  country: string;
  countryCode: string;
  city: string;
  region: ServerRegion;
  host: string;
  port: number;
  protocol: VpnProtocol;
  cipher: string;
  pingMs: number;
  jitterMs: number;
  loadPercent: number;
  maxBandwidthMbps: number;
  supportsIpv6: boolean;
  supportsQuic: boolean;
  antiDpi: boolean;
  source: 'auto-feed' | 'subscription' | 'manual';
  rawUri?: string;
  lastCheckedAt: string;
}

export interface SubscriptionSource {
  id: string;
  name: string;
  url: string;
  enabled: boolean;
  lastSyncAt: string | null;
  nodeCount: number;
  status: 'idle' | 'syncing' | 'ok' | 'error';
  errorMessage?: string;
}

export interface SpeedSample {
  timestamp: number;
  label: string;
  downloadMbps: number;
  uploadMbps: number;
  pingMs: number;
}

export interface DailyTrafficRecord {
  dateLabel: string;
  downloadMb: number;
  uploadMb: number;
}

export interface VpnSettings {
  theme: 'dark' | 'light';
  autoConnectQuietServer: boolean;
  autoSyncConfigs: boolean;
  syncIntervalHours: 1 | 6 | 12 | 24;
  preferredProtocol: VpnProtocol | 'auto';
  smartNetworkSwitch: boolean;
  preferWifiOverCellular: boolean;
  seamlessRoaming: boolean;
  batteryMode: BatteryMode;
  keepaliveSeconds: number;
  killSwitchMode: KillSwitchMode;
  dnsLeakProtection: boolean;
  ipv6Block: boolean;
  webrtcBlock: boolean;
  routingMode: RoutingMode;
  customDns: string;
  mtu: number;
  tlsFragmentEnabled: boolean;
  fragmentLength: string;
  fragmentInterval: string;
  muxEnabled: boolean;
  bypassDomains: string;
  appSplitMode: AppSplitMode;
  appRules: AppRuleEntry[];
}

export interface LeakTestResult {
  checkedAt: string;
  dnsProtected: boolean;
  dohReachable: boolean;
  dohLatencyMs: number;
  webrtcProtected: boolean;
  ipv6Blocked: boolean;
  killSwitchReady: boolean;
  observedTransport: string;
}
