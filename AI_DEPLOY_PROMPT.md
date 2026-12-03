# 用 AI 助手在本机部署

## 复制给 AI 的指令

将以下整段复制到你使用的 AI 中。具备本机文件和终端权限的 AI 可以直接执行；普通聊天模式可按同一指令逐步指导你操作。

```text
请在我当前使用的 macOS 或 Windows 电脑上实际部署开源项目“圣诞照片树”ChristmasTree-Photo，源码任选可访问的仓库：https://gitee.com/noahq/ChristmasTree-Photo 或 https://github.com/NoahQiu/ChristmasTree-Photo。先确认你的文件和终端工具是否真正运行在我的电脑上，而不是云端容器：若可以操作本机，请检查环境，必要时从官方渠道安装 Git 和 Python 3.7+，下载源码并保留已有 photos 照片，运行 start_local.py 且保持本机服务运行，验证首页与 /photo-manifest.json 可访问，最后告诉我 photos 文件夹的绝对路径、应放入 1～20 张 JPG/JPEG/PNG/WebP 照片的要求，以及程序实际打印的本机访问地址；不要上传或公开我的照片，也不要把服务开放到公网。若你只有聊天或云端工具、不能操作我的电脑，请明确说尚未部署，并给我适合当前系统的可复制命令，逐步带我完成和验证。
```

## 详细执行清单

如果使用支持操作本机终端的 AI 编程工具，也可复制以下详细版本。

```text
请在我的电脑上部署 ChristmasTree-Photo（圣诞照片树）。源码仓库任选一个可访问的地址：
GitHub：https://github.com/NoahQiu/ChristmasTree-Photo
Gitee：https://gitee.com/noahq/ChristmasTree-Photo

请直接执行以下工作，并在结束时给我照片文件夹的绝对路径和本机访问地址：

1. 从上面可访问的地址，在适合当前操作系统的用户目录下载或克隆公开仓库。若已有同名目录，先检查现有内容，不要覆盖我的照片。
2. 检查 Python 3.7 或更新版本是否可用。macOS 优先使用 python3，Windows 优先使用 py -3，其次 python。若版本过旧或没有 Python，说明需要安装的官方版本和最短安装步骤，然后继续完成能执行的部分。
3. 创建项目内的 photos 文件夹（如果已存在则保留），告诉我它的绝对路径。只在本机读取这个文件夹，不要上传或提交我的照片。
4. 在项目目录运行 start_local.py，让服务持续运行。读取程序输出的实际端口，不要预设一定是 8765。
5. 检查首页和 /photo-manifest.json 可访问，再把程序输出的本机访问地址原样告诉我。

我稍后会把 JPG、JPEG、PNG 或 WebP 照片放进 photos 文件夹。页面会自动识别，最多使用按文件名排序的前 20 张。若遇到端口占用，使用启动脚本自动选择的新端口。不要把服务开放到公网。
```

本机启动只需 Python 3，无需 Node.js、npm 或在线 CDN。照片文件夹路径和访问地址以启动脚本实际输出为准。
