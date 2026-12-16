# Changelog

All notable changes to **ChristmasTree-Photo** are documented in this file.

## [v1.1.0] - 2026-12-17

### Added
- `start_local.py` 新增 `--lan` 与 `--host` 参数，支持一行命令开启局域网 HTTP 访问（适用于手机/平板触屏浏览，无需安装证书）。
- `serve_https.py` 支持无参数一键启动：自动探测当前局域网所有活跃 IPv4 地址（排除回环、链路本地及常见代理虚拟网卡地址）、自动创建跨平台 TLS 证书目录、并在 IP 变化时自动复用已有本地 CA 重新签发 `server.crt`（无需设备重新安装 `root.cer`）。
- `serve_https.py` 复用端口顺延逻辑（默认端口 `8765` 被占用时自动尝试后续 10 个端口）。
- `scripts/generate-local-tls.sh` 支持传入多个 IPv4 地址写入证书 SAN（例如同时包含有线与无线网卡 IP）。

### Fixed
- 修复电脑切换网络或 DHCP 分配新 IP 后，旧 TLS 证书与硬编码 `--host` 导致局域网设备无法访问的问题。

## [v1.0.0] - 2026-12-03

### Added
- 初始开源版本：Three.js 3D 圣诞照片树、MediaPipe Hands 手势识别、自动照片发现与展示、`start_local.py` 本机服务、`serve_https.py` 局域网 HTTPS 服务及 AI 部署指令。
