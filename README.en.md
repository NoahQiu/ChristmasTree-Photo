# ChristmasTree-Photo · 圣诞照片树

[简体中文](README.md) · Current version: **v1.4.0** ([Changelog](CHANGELOG.md))

Source repositories: [GitHub](https://github.com/NoahQiu/ChristmasTree-Photo) · [Gitee](https://gitee.com/noahq/ChristmasTree-Photo)

A browser based 3D Christmas tree for up to 20 personal photos. It uses Three.js for the scene, MediaPipe Hands for optional camera gestures, and a built-in Web Audio Christmas music box (or custom audio files placed in `music/`) for background music. The on screen controls work without a camera, and press `M` or click the Music button to toggle BGM.

## Deploy with an AI assistant

Copy the [AI deployment prompt](AI_DEPLOY_PROMPT.md) into an assistant that can use files and a terminal on your computer. It should download and run the app, verify the local page, then report the photo folder and actual local URL. A chat-only assistant can use the same prompt to guide you, but should state clearly that it has not deployed the app itself.

## Manual one-line setup

Install Git and Python 3.7 or newer first. Run the appropriate line in the folder where you want to keep the project:

macOS Terminal:

```bash
git clone https://github.com/NoahQiu/ChristmasTree-Photo.git && cd ChristmasTree-Photo && python3 start_local.py
```

Windows PowerShell (including 5.1):

```powershell
git clone https://github.com/NoahQiu/ChristmasTree-Photo.git; if ($LASTEXITCODE -eq 0) { Set-Location ChristmasTree-Photo; python start_local.py }
```

If GitHub is slow to reach, replace the repository URL with `https://gitee.com/noahq/ChristmasTree-Photo.git`. The script prints the absolute photo folder path and local URL. Put photos in that folder, open the printed URL, and leave the terminal running. Press `Ctrl+C` to stop. If `python` is unavailable on Windows, use `py -3` in its place. If the project folder already exists, start from inside it instead of cloning over your photos.

## Run locally

1. Install Python 3.7 or newer.
2. Put 1 to 20 `.jpg`, `.jpeg`, `.png`, or `.webp` files in `photos/`. Files are shown in filename order.
3. Run `python3 start_local.py` on macOS, or `py -3 start_local.py` on Windows. If `py` is unavailable, try `python start_local.py`.
4. Open the URL printed by the script. It normally starts at `http://127.0.0.1:8765/`; an occupied port makes it choose the next available port. The page checks the photo folder about every four seconds and updates automatically. Only the first 20 files in filename order are used.

Allow camera access to use gestures. A fist shows the tree, one open hand shows the stars, and a thumb-and-index pinch opens a photo. To start the ambient slideshow, open both hands with all fingers visible and hold for about three seconds; the camera status shows a countdown. To exit, lower or change your hands first, then open both hands again for about three seconds. Keeping the original pose does not toggle it repeatedly. After exiting, single-hand gestures work again. The slideshow starts in the star scene, waits about two seconds, shows each real photo for about three seconds, returns to the stars for about two seconds, and repeats in filename order. At least one real photo is required. The on-screen Auto Show button and `4` key provide the same toggle; other scene controls also stop the slideshow.

The script prints the absolute photo folder path. Personal photos are ignored by Git. Runtime libraries and fonts are included, so local use does not require a CDN, Node.js, or npm.

Use a modern browser with WebGL and JavaScript modules on macOS, Windows, iOS, Android, or HarmonyOS. Camera gestures also require WebAssembly, camera permission, and a secure browser context (`localhost` or trusted HTTPS). Device performance and browser support vary; the on screen controls provide the same main actions when gestures are unavailable.

## Access from other devices on your LAN

- **Touch / viewing only (HTTP, no certificate required):** run `python3 start_local.py --lan` (or `py -3 start_local.py --lan` on Windows) and open the printed `http://<LAN-IP>:8765/` URL on your phone or tablet.
- **With camera gestures (HTTPS):** run `python3 serve_https.py --trust` (requires `openssl`). It automatically detects your active LAN IPv4 addresses, generates or renews the server certificate when your IP changes, trusts the local CA on your computer (once confirmed in the OS prompt) so local browser access has no security warning, and prints the `https://<LAN-IP>:8765/` URLs and `root.cer` path. On other devices (phones/tablets), install and trust `root.cer` once; subsequent IP changes only require restarting `serve_https.py`. Do not expose the port to the public internet, and allow the port in your OS firewall if needed.

For an AI coding assistant, see the [local deployment prompt](AI_DEPLOY_PROMPT.md).

Project code is under [MIT](LICENSE). Bundled dependencies have their own licenses in [third party notices](THIRD_PARTY_NOTICES.md).
