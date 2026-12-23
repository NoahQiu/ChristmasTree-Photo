# ✨ ChristmasTree-Photo · 圣诞照片树

[English](README.en.md) · 当前版本：**v1.4.0**（[更新日志](CHANGELOG.md)）

源码仓库：[GitHub](https://github.com/NoahQiu/ChristmasTree-Photo) · [Gitee](https://gitee.com/noahq/ChristmasTree-Photo)

一个基于 **Three.js (WebGL + UnrealBloomPass)** 与 **MediaPipe Hands** 手势识别的 3D 交互式 LED 圣诞树展示应用。可在浏览器中展示最多 20 张个人照片。

---

## 🌟 核心特性

- **24K 黄金 Bling 3D 圣诞树**：由程序化黄金摄影棚环境贴图（PMREM）、金属质感金球、红绿宝石球、装饰方块及随机闪烁的星芒粒子构成，配合半分辨率 `UnrealBloomPass` 呈现温润的金色辉光。
- **唯美 3D 透视落雪**：近景至远景纵深飘雪与深空星尘。
- **3 种交互状态**：
  1. **状态 1（圣诞树形态）**：3D 树体微转动与随机闪光，支持手势挥动或拖拽控制旋转方向与快慢。
  2. **状态 2（漫天繁星扩散态）**：树上所有光点、亮球与拍立得向全屏 3D 空间爆发扩散。
  3. **状态 3（拍立得照片特写）**：选中的照片从树上对应位置由远及近、从小变大飞出至屏幕中央，带有轻柔呼吸微动态。
- **隔空手势控制（支持 macOS iPhone 连续互通相机 & 移动设备前置相机）**：
  - ✊ **握拳**：切换至状态 1（圣诞树）
  - 🖐 **张开手掌**：切换至状态 2（漫天繁星）
  - 🤏 **食指与大拇指捏合**：触发状态 3（弹出拍立得照片卡）
  - 👋 **左右挥手**：控制圣诞树旋转方向与速度
- **自动照片展示**：双手十指张开保持约 3 秒可进入或退出自动模式；具体操作见下方“使用说明”。
- **跨设备屏幕操作**：页面下方可点选圣诞树、繁星、照片；鼠标或手指拖动可旋转。无摄像头时也能使用。
- **节日背景音乐（BGM）**：首次点击或触控页面后自动播放内置的圣诞八音盒组曲，也可在 `music/` 放入自己的 `.mp3`/`.m4a`/`.wav` 等音频文件；支持底部「🎵 音乐」按钮或 `M` 键随时开关。

---

## 📁 目录结构

```text
ChristmasTree-Photo/
├── index.html                  # 主入口页面（零构建，直接运行）
├── start_local.py              # macOS / Windows 本机启动与照片自动发现
├── serve_https.py              # 局域网 HTTPS 服务（可选）
├── css/
│   └── style.css               # 样式与拍立得过场动画
├── js/
│   ├── config.js               # 占位照片与场景/手势参数配置
│   ├── tree-scene.js           # Three.js 3D 渲染、Bloom 与粒子动画引擎
│   ├── gesture-controller.js   # MediaPipe Hands 摄像头与手势识别模块
│   └── main.js                 # 事件绑定与键盘/触控兜底交互
├── photos/                     # 放置个人照片（已在 .gitignore 中忽略）
├── vendor/                     # 本地 Three.js、MediaPipe 与字体资源
├── THIRD_PARTY_NOTICES.md      # 第三方依赖许可
├── LICENSE                     # MIT 开源协议
└── README.md
```

---

## 🚀 快速开始

### 交给 AI 在本机部署

将 [可复制的 AI 部署指令](AI_DEPLOY_PROMPT.md) 发给具备本机文件和终端权限的 AI 助手。它应下载项目、检查环境、启动服务、验证页面，并告诉你照片文件夹的绝对路径和实际访问地址。若 AI 只有聊天能力，同一指令会让它逐步指导你操作，不会把指导误报成已完成部署。

### 手动下载并启动（备用）

先安装 Git 和 Python 3.7 或更新版本，在希望存放项目的目录打开终端，然后复制对应的一整行命令。以下使用 Gitee 地址；若访问 GitHub 更快，可将命令中的 `https://gitee.com/noahq/ChristmasTree-Photo.git` 换成 `https://github.com/NoahQiu/ChristmasTree-Photo.git`。

macOS 终端：

```bash
git clone https://gitee.com/noahq/ChristmasTree-Photo.git && cd ChristmasTree-Photo && python3 start_local.py
```

Windows PowerShell（兼容系统自带的 PowerShell 5.1）：

```powershell
git clone https://gitee.com/noahq/ChristmasTree-Photo.git; if ($LASTEXITCODE -eq 0) { Set-Location ChristmasTree-Photo; python start_local.py }
```

命令会下载完整源码并启动本机服务。终端会打印 **照片文件夹的绝对路径** 和 **本机访问地址**；按实际输出打开浏览器，通常是 `http://127.0.0.1:8765/`。把照片复制到打印出的文件夹后，页面会自动识别。保持终端运行，按 `Ctrl+C` 停止。若 Windows 的 `python` 命令不可用，可将上面命令末尾的 `python` 改为 `py -3`。已有同名项目文件夹时，先进入该文件夹运行 `python3 start_local.py`（macOS）或 `python start_local.py`（Windows），不要重新克隆覆盖照片。

### 1. 放入照片
将 1～20 张 `.jpg`、`.jpeg`、`.png` 或 `.webp` 图片放入 `photos/`。图片按文件名排序；建议用 `01.jpg`、`02.jpg` 等名称控制顺序。超过 20 张时只使用排序后的前 20 张。页面约每 4 秒检查一次照片目录的变化，自动更新新增、删除或同名替换的照片，无需刷新或重启。未放满 20 张时，其余卡片显示圣诞主题占位图；自动展示只播放真实照片。

`photos/` 已被 `.gitignore` 忽略；公开源码时不会包含个人照片。

### 2. 本机运行（macOS / Windows）
需要 Python 3.7 或更新版本。启动脚本只监听本机地址，并在终端打印照片文件夹路径和访问地址：

```bash
# macOS
python3 start_local.py

# Windows（如 python 命令不可用，可试 py）
python start_local.py
```
通常访问 `http://127.0.0.1:8765/`；若 8765 已被占用，脚本会尝试后续端口，并打印实际地址。保持终端运行即可使用，按 `Ctrl+C` 停止。

想让 AI 带你完成部署，可复制 [AI 部署指令](AI_DEPLOY_PROMPT.md)。

这是浏览器应用，在 macOS、Windows、iOS、Android、鸿蒙等系统上使用时，需要支持 WebGL 和 JavaScript 模块的现代浏览器。相机手势识别还需要浏览器支持 WebAssembly，并在本机 `localhost` 或可信 HTTPS 地址授权相机。实际性能取决于设备的图形能力；若浏览器不支持 WebGL，页面无法显示 3D 场景。

### 3. 局域网 iPad / 手机访问

根据是否需要在手机或平板上开启摄像头手势，有两种启动方式：

- **方式 A（推荐，支持摄像头手势 · 一键 HTTPS）**：
  直接运行以下任一命令，脚本会自动探测本机当前所有局域网 IP（有线/无线），并在 IP 变化时自动复用本地 CA 重新签发服务端证书：

  ```bash
  # macOS（加 --trust 可同时在本机钥匙串信任根证书，消除本机浏览器警告）
  python3 serve_https.py --trust

  # Windows（需已安装 OpenSSL，如 Git for Windows 自带）
  py -3 serve_https.py --trust
  ```

  终端会打印所有局域网访问地址（例如 `https://192.168.1.10:8765/`）和根证书 `root.cer` 的路径。加上 `--trust` 并在系统弹窗中确认一次后，**本机**浏览器打开 `https://` 也不会再提示不安全；之后即使更换 IP，重启服务也不需重新信任。首次在**手机/iPad 等其他设备**上使用时，将 `root.cer` 传到设备并安装；在 iPhone/iPad 上还需进入“设置 → 通用 → 关于本机 → 证书信任设置”，为该本地 CA 开启完全信任。之后即使电脑更换了局域网 IP，重启 `serve_https.py` 即可自动适配，无需重新安装 `root.cer`。

- **方式 B（仅触屏浏览照片 · 免证书 HTTP）**：
  如果不需要在手机/平板上使用摄像头，只需加上 `--lan` 参数即可直接通过 HTTP 访问：

  ```bash
  python3 start_local.py --lan
  ```

  其他设备直接打开终端打印的 `http://<局域网IP>:8765/` 即可。

如仍需手动指定单个或多个 IP 生成证书，也可使用 `sh scripts/generate-local-tls.sh <IP1> [IP2 ...]` 配合 `--host` / `--cert` / `--key` 参数。CA 私钥保存在项目目录之外，不要发送 `root.key` 或 `server.key`。局域网服务没有登录保护；同一网络中能访问该地址的设备也能查看展示的照片，请勿直接将此端口映射到公网。若其他设备无法连接，请检查系统防火墙是否放行对应端口。

---

## 🙌 使用说明

打开启动脚本打印的地址后，允许浏览器使用摄像头。需要时可在页面的“选择摄像头”区域切换设备；Mac 也可以选用 iPhone 连续互通相机。右下角的小窗会显示摄像头画面和手势识别状态。没有摄像头或未授权时，仍可点击页面按钮或使用下方键盘快捷键。

| 操作 | 效果 |
|---|---|
| 单手握拳 ✊ | 回到状态 1：圣诞树 |
| 单手张开手掌 🖐 | 进入状态 2：漫天繁星 |
| 单手食指与拇指捏合 🤏 | 进入状态 3：展示照片 |
| 左右挥手、鼠标或手指横向拖动 | 调整圣诞树旋转方向和速度 |
| 双手同时张开，尽量露出十指，持续约 3 秒 🙌 | 开启自动照片展示；摄像头状态栏会显示倒计时 |

**退出自动展示：**开启后，先放下双手或改变手势，让识别器看到双手不再同时张开；随后再次将双手张开并保持约 3 秒。状态栏显示退出后，就能继续使用单手握拳、张掌、捏合等手势。持续保持第一次的双手张开姿势不会反复触发开关。

自动展示从状态 2 开始，约 2 秒后显示第一张真实照片；每张照片完整展示约 3 秒，随后回到状态 2 约 2 秒，再播放下一张。照片按文件名排序循环，最多使用前 20 张；未放入真实照片时不能启动自动展示。也可点击“自动展示”按钮或按 `4` 开启和退出。点击其他场景按钮或按 `1`、`2`、`3` 也会结束自动展示。

---

## ⌨️ 键盘快捷键（兜底控制）

| 按键 | 功能 |
|---|---|
| `1` / `2` | 切换状态 1（圣诞树）/ 状态 2（漫天繁星） |
| `3` / `空格` | 打开拍立得照片 / 切换下一张 |
| `4` | 开始 / 停止自动照片展示 |
| `Esc` | 关闭拍立得照片 |
| `←` / `→` / `R` | 改变旋转方向 |
| `↑` / `↓` | 加快 / 减慢旋转速度 |
| `M` | 开启 / 静音背景音乐（BGM） |

---

## 📄 开源协议

本项目代码基于 [MIT License](LICENSE) 开源；随项目提供的库与字体分别遵循 [第三方许可](THIRD_PARTY_NOTICES.md)。运行时无需从外部 CDN 加载这些依赖。
