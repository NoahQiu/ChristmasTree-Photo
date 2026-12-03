# Photo Christmas Tree

[简体中文](README.md)

Source repositories: [GitHub](https://github.com/NoahQiu/PhotoChristmasTree) · [Gitee](https://gitee.com/noahq/PhotoChristmasTree)

A browser based 3D Christmas tree for up to 20 personal photos. It uses Three.js for the scene and MediaPipe Hands for optional camera gestures. The on screen controls work without a camera.

## Run locally

1. Install Python 3.7 or newer.
2. Put 1 to 20 `.jpg`, `.jpeg`, `.png`, or `.webp` files in `photos/`. Files are shown in filename order.
3. Run `python3 start_local.py` on macOS, or `py -3 start_local.py` on Windows. If `py` is unavailable, try `python start_local.py`.
4. Open the URL printed by the script. It normally starts at `http://127.0.0.1:8765/`; an occupied port makes it choose the next available port. The page checks the photo folder about every four seconds and updates automatically. Only the first 20 files in filename order are used.

Hold both hands fully open for three seconds to start the ambient slideshow. Release or change the gesture, then hold both hands open for another three seconds to stop it and return to single hand controls. Each cycle shows the stars for two seconds and one real photo for three seconds. The on screen Auto Show button and `4` key provide the same toggle.

The script prints the absolute photo folder path. Personal photos are ignored by Git. Runtime libraries and fonts are included, so local use does not require a CDN, Node.js, or npm.

Use a modern browser with WebGL and JavaScript modules on macOS, Windows, iOS, Android, or HarmonyOS. Camera gestures also require WebAssembly, camera permission, and a secure browser context (`localhost` or trusted HTTPS). Device performance and browser support vary; the on screen controls provide the same main actions when gestures are unavailable.

For an AI coding assistant, see the [local deployment prompt](AI_DEPLOY_PROMPT.md).

Project code is under [MIT](LICENSE). Bundled dependencies have their own licenses in [third party notices](THIRD_PARTY_NOTICES.md).
