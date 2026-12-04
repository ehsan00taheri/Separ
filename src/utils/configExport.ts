import type { TargetPlatform, VpnServer, VpnSettings } from '../types/vpn';

export function buildServerShareUri(server: VpnServer, settings: VpnSettings): string {
  if (server.rawUri) {
    return server.rawUri;
  }

  const encodedName = encodeURIComponent(server.name);
  const sampleUuid = 'a4f8d210-7c3b-4e92-b1a8-92d4e8c01f33';

  if (server.protocol === 'wireguard') {
    return `wg://${server.host}:${server.port}?mtu=${settings.mtu}&keepalive=${settings.keepaliveSeconds}&cipher=chacha20-poly1305#${encodedName}`;
  }

  if (server.protocol === 'hysteria2') {
    return `hy2://${sampleUuid}@${server.host}:${server.port}/?sni=${server.host}&alpn=h3&obfs=salamander#${encodedName}`;
  }

  if (server.protocol === 'trojan-tls') {
    return `trojan://${sampleUuid}@${server.host}:${server.port}?security=tls&sni=${server.host}&type=ws&path=%2Fws#${encodedName}`;
  }

  const fragmentParams = settings.tlsFragmentEnabled
    ? `&fragment=${encodeURIComponent(`${settings.fragmentLength},${settings.fragmentInterval}`)}`
    : '';

  return `vless://${sampleUuid}@${server.host}:${server.port}?encryption=none&flow=xtls-rprx-vision&security=reality&sni=www.cloudflare.com&fp=chrome&type=tcp${fragmentParams}#${encodedName}`;
}

export function buildWireGuardConf(server: VpnServer, settings: VpnSettings): string {
  const allowedIps = settings.ipv6Block ? '0.0.0.0/0' : '0.0.0.0/0, ::/0';
  const dnsLine = settings.dnsLeakProtection ? '1.1.1.1, 9.9.9.9' : '1.1.1.1';

  return `[Interface]
# پیکربندی بهینه سپر نت - ${server.name}
PrivateKey = <CLIENT_CURVE25519_PRIVATE_KEY>
Address = 10.66.66.2/32
DNS = ${dnsLine}
MTU = ${settings.mtu}

[Peer]
PublicKey = 8kT9pQmL4xN2vR7wY1zC5bF3dG6hJ0sA2eU4iO9pW1k=
PresharedKey = 3mN8bV2cX5zL9kJ4hG7fD1sA6pO0iU3yT5rE2wQ8nM=
Endpoint = ${server.host}:${server.port}
AllowedIPs = ${allowedIps}
PersistentKeepalive = ${settings.keepaliveSeconds}
`;
}

export function buildSingBoxProfile(
  server: VpnServer,
  settings: VpnSettings,
  platform: TargetPlatform,
): string {
  const isMobile = platform === 'android' || platform === 'ios';
  const strictKillSwitch = settings.killSwitchMode === 'strict';
  const bypassRules =
    settings.routingMode === 'bypass-iran'
      ? [
          { geosite: ['ir', 'private'], outbound: 'direct' },
          { geoip: ['ir', 'private'], outbound: 'direct' },
        ]
      : [{ ip_is_private: true, outbound: 'direct' }];

  const outbound =
    server.protocol === 'wireguard'
      ? {
          type: 'wireguard',
          tag: 'proxy-out',
          server: server.host,
          server_port: server.port,
          local_address: ['10.66.66.2/32'],
          private_key: '<CLIENT_PRIVATE_KEY>',
          peer_public_key: '8kT9pQmL4xN2vR7wY1zC5bF3dG6hJ0sA2eU4iO9pW1k=',
          mtu: settings.mtu,
        }
      : server.protocol === 'hysteria2'
        ? {
            type: 'hysteria2',
            tag: 'proxy-out',
            server: server.host,
            server_port: server.port,
            password: 'separnet-hy2-token',
            tls: {
              enabled: true,
              server_name: server.host,
              alpn: ['h3'],
            },
          }
        : {
            type: 'vless',
            tag: 'proxy-out',
            server: server.host,
            server_port: server.port,
            uuid: 'a4f8d210-7c3b-4e92-b1a8-92d4e8c01f33',
            flow: server.protocol === 'vless-reality' ? 'xtls-rprx-vision' : undefined,
            tls: {
              enabled: true,
              server_name: 'www.cloudflare.com',
              utls: { enabled: true, fingerprint: 'chrome' },
            },
          };

  const selectedApps = (settings.appRules || []).filter((a) => a.selected);
  const selectedPackages = selectedApps.map((a) => a.packageId).filter(Boolean);
  const selectedProcesses = selectedApps.map((a) => a.processName).filter(Boolean);

  const appRoutingRules: Array<Record<string, unknown>> = [];
  if (settings.appSplitMode === 'exclude' && selectedApps.length > 0) {
    if (isMobile && selectedPackages.length > 0) {
      appRoutingRules.push({ package_name: selectedPackages, outbound: 'direct' });
    } else if (!isMobile && selectedProcesses.length > 0) {
      appRoutingRules.push({ process_name: selectedProcesses, outbound: 'direct' });
    }
  } else if (settings.appSplitMode === 'include' && selectedApps.length > 0) {
    if (isMobile && selectedPackages.length > 0) {
      appRoutingRules.push({ package_name: selectedPackages, outbound: 'proxy-out' });
    } else if (!isMobile && selectedProcesses.length > 0) {
      appRoutingRules.push({ process_name: selectedProcesses, outbound: 'proxy-out' });
    }
  }

  const routeFinal =
    settings.appSplitMode === 'include' && selectedApps.length > 0 ? 'direct' : 'proxy-out';

  const config = {
    log: { level: 'warn', timestamp: true },
    dns: {
      servers: [
        {
          tag: 'doh-secure',
          address: settings.customDns || 'https://1.1.1.1/dns-query',
          detour: 'proxy-out',
        },
        {
          tag: 'dns-direct',
          address: 'local',
          detour: 'direct',
        },
      ],
      strategy: settings.ipv6Block ? 'ipv4_only' : 'prefer_ipv4',
      disable_cache: false,
    },
    inbounds: [
      {
        type: 'tun',
        tag: 'tun-in',
        interface_name: isMobile ? 'tun0' : 'separnet-tun',
        inet4_address: '172.19.0.1/30',
        mtu: settings.mtu,
        auto_route: true,
        strict_route: strictKillSwitch,
        stack: isMobile ? 'system' : 'mixed',
        sniff: true,
      },
    ],
    outbounds: [
      outbound,
      { type: 'direct', tag: 'direct' },
      { type: 'block', tag: 'block' },
      { type: 'dns', tag: 'dns-out' },
    ],
    route: {
      auto_detect_interface: settings.smartNetworkSwitch,
      final: routeFinal,
      rules: [
        { protocol: 'dns', outbound: 'dns-out' },
        ...appRoutingRules,
        ...(settings.killSwitchMode !== 'off'
          ? [{ network: 'udp', port: 443, outbound: 'proxy-out' }]
          : []),
        ...bypassRules,
      ],
    },
  };

  return JSON.stringify(config, null, 2);
}

export function buildClashMetaYaml(server: VpnServer, settings: VpnSettings): string {
  const bypassSection =
    settings.routingMode === 'bypass-iran'
      ? `  - GEOSITE,ir,DIRECT\n  - GEOIP,IR,DIRECT`
      : '';

  const selectedApps = (settings.appRules || []).filter((a) => a.selected);
  const processRules = selectedApps
    .map((app) => {
      const target = settings.appSplitMode === 'include' ? 'SeparNet-Auto' : 'DIRECT';
      return `  - PROCESS-NAME,${app.processName},${target}`;
    })
    .join('\n');
  const matchTarget =
    settings.appSplitMode === 'include' && selectedApps.length > 0 ? 'DIRECT' : 'SeparNet-Auto';

  return `# پروفایل Clash Meta (Mihomo) - سپر نت
mixed-port: 7890
allow-lan: false
mode: rule
log-level: warning
ipv6: ${settings.ipv6Block ? 'false' : 'true'}
unified-delay: true
tcp-concurrent: ${settings.seamlessRoaming ? 'true' : 'false'}

dns:
  enable: ${settings.dnsLeakProtection ? 'true' : 'false'}
  enhanced-mode: fake-ip
  nameserver:
    - ${settings.customDns || 'https://1.1.1.1/dns-query'}

tun:
  enable: true
  stack: system
  auto-route: true
  strict-route: ${settings.killSwitchMode === 'strict' ? 'true' : 'false'}
  mtu: ${settings.mtu}

proxies:
  - name: "${server.name}"
    type: ${server.protocol === 'wireguard' ? 'wireguard' : server.protocol === 'hysteria2' ? 'hysteria2' : server.protocol === 'trojan-tls' ? 'trojan' : 'vless'}
    server: ${server.host}
    port: ${server.port}
    udp: true

proxy-groups:
  - name: "SeparNet-Auto"
    type: url-test
    proxies:
      - "${server.name}"
    url: "https://www.gstatic.com/generate_204"
    interval: ${settings.batteryMode === 'eco' ? 300 : 120}

rules:
  - IP-CIDR,192.168.0.0/16,DIRECT,no-resolve
${processRules ? `${processRules}\n` : ''}${bypassSection ? `${bypassSection}\n` : ''}  - MATCH,${matchTarget}
`;
}

export function getPlatformClients(platform: TargetPlatform): Array<{
  name: string;
  format: 'uri' | 'singbox' | 'wireguard' | 'clash';
  note: string;
}> {
  switch (platform) {
    case 'android':
      return [
        { name: 'v2rayNG / NekoBox', format: 'uri', note: 'پشتیبانی کامل از VLESS Reality و Fragment' },
        { name: 'Hiddify / Sing-box', format: 'singbox', note: 'پشتیبانی از کیل‌سوئیچ strict_route و سوئیچ شبکه' },
        { name: 'WireGuard رسمی', format: 'wireguard', note: 'کمترین مصرف باتری در اندروید' },
      ];
    case 'ios':
      return [
        { name: 'Shadowrocket / Streisand', format: 'uri', note: 'اسکن سریع QR کد در آیفون و آیپد' },
        { name: 'Sing-box / FoXray', format: 'singbox', note: 'پشتیبانی از TUN سیستمی iOS و DoH' },
        { name: 'WireGuard iOS', format: 'wireguard', note: 'اتصال آنی On-Demand بین Wi-Fi و 5G' },
      ];
    case 'windows':
      return [
        { name: 'Clash Verge / Mihomo', format: 'clash', note: 'پشتیبانی از TUN Mode و دور زدن سایت‌های داخلی' },
        { name: 'v2rayN / Hiddify', format: 'singbox', note: 'اجرای هسته Sing-box با کیل‌سوئیچ کامل' },
        { name: 'WireGuard Desktop', format: 'wireguard', note: 'سرعت بومی کارت شبکه مجازی' },
      ];
    case 'macos':
      return [
        { name: 'Sing-box Mac / ClashX Meta', format: 'singbox', note: 'سازگار با اپل سیلیکون و Network Extension' },
        { name: 'WireGuard macOS', format: 'wireguard', note: 'اتصال سبک و پایدار در پس‌زمینه' },
      ];
    case 'linux':
      return [
        { name: 'Sing-box CLI / Systemd', format: 'singbox', note: 'سرویس سیستمی با nftables Kill Switch' },
        { name: 'wg-quick / NetworkManager', format: 'wireguard', note: 'ماژول مستقیم کرنل لینوکس' },
      ];
  }
}
