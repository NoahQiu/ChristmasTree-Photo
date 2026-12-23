# Changelog

All notable changes to **ChristmasTree-Photo** are documented in this file.

## [v1.4.0] - 2026-12-24

### Improved
- 将照片展示卡片的最大宽度从 400px 扩大 70% 至 680px，并根据视口宽高收缩，避免小屏幕溢出。同步更新首屏内联样式与样式表版本，减少首次加载时的尺寸跳动。
- 局域网 HTTPS 服务新增 `--trust` 选项，可将本地根证书加入 macOS 或 Windows 当前用户的受信任证书存储，方便本机浏览器访问。其他设备仍需分别安装并信任根证书。

## [v1.3.0] - 2026-12-17

### Improved
- **BGM 默认开启**：默认保持音乐开启状态，页面加载即尝试播放；若受浏览器自动播放策略限制，则在首次点击/触控/按键时无缝自动响起（[js/bgm-player.js](js/bgm-player.js)、[js/main.js](js/main.js)）。
- **照片随机填满全树相框**：当 `photos/` 中的照片不足 20 张时，先保证每张真实照片都出现，再从已有照片中随机打乱填满全部 20 个拍立得相框，营造满满一年的回忆感（[js/main.js](js/main.js)）。
- **树体下端更加饱满**：优化 [js/tree-scene.js](js/tree-scene.js) 的高度加权采样与底部下摆轮廓，并在 [js/config.js](js/config.js) 提升金球、宝石球、装饰方块与星芒粒子数量，消除底部稀疏感。

## [v1.2.1] - 2026-12-17

### Improved
- 重构内置圣诞 BGM 音色与编排（[js/bgm-player.js](js/bgm-player.js)）：
  - 旋律提升至清脆的 `C5–G6` 钢片琴/水晶风铃音区，加入金属钟琴泛音瞬态（“叮叮叮”质感）与句间高音星光闪烁音符。
  - 新增 3.2 秒立体声空间混响（`ConvolverNode`）、立体声声像微调、柔和空灵铺底和弦与轻柔雪橇铃微光，营造更浓厚的冬夜圣诞氛围。

## [v1.2.0] - 2026-12-17

### Added
- 新增 **圣诞背景音乐（BGM）** 氛围支持（[js/bgm-player.js](js/bgm-player.js)）：
  - **开箱即用**：内置基于 Web Audio API 合成的温暖八音盒/钢片琴风格圣诞组曲（*We Wish You a Merry Christmas*、*Jingle Bells*、*Silent Night*），无需外部音频文件或 CDN，首次点击/触控/按键页面时自动开始播放。
  - **自定义音乐支持**：可在 `music/` 目录放入 `.mp3`、`.m4a`、`.aac`、`.wav`、`.ogg` 或 `.flac` 音频文件，服务端通过 `/bgm-manifest.json` 自动发现并循环播放。
  - **界面与快捷键**：底部控制栏新增「🎵 音乐 / 🔇 静音」按钮，支持快捷键 `M` 随时开关。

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
