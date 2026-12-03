# 用 AI 助手在本机部署

将下方整段文字复制到支持操作本机终端的 AI 编程工具中。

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
