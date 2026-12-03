"""Run the Christmas tree locally and discover photos without editing code."""

import argparse
import errno
import json
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import quote, unquote, urlsplit


PROJECT_DIR = Path(__file__).resolve().parent
PHOTO_DIR = PROJECT_DIR / "photos"
PHOTO_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp"}
MAX_PHOTOS = 20


def list_photos():
    PHOTO_DIR.mkdir(exist_ok=True)
    return sorted(
        (path for path in PHOTO_DIR.iterdir()
         if path.is_file() and not path.is_symlink()
         and path.suffix.lower() in PHOTO_EXTENSIONS),
        key=lambda path: path.name.casefold(),
    )


def photo_record(path):
    details = path.stat()
    return {
        "src": f"./photos/{quote(path.name)}?v={details.st_mtime_ns}-{details.st_size}",
        "caption": "2026 Moment",
    }


class PhotoHandler(SimpleHTTPRequestHandler):
    def allowed_file(self):
        path = unquote(urlsplit(self.path).path)
        if path in ("/", "/index.html", "/christmas-tree.html", "/photo-manifest.json"):
            return True
        parts = path.split("/")
        if (not path.startswith("/") or "\\" in path or
                any(part in ("", ".", "..") or part.startswith(".") for part in parts[1:])):
            return False
        if len(parts) < 3 or parts[1] not in ("css", "js", "vendor", "photos"):
            return False
        if parts[1] == "photos":
            return (len(parts) == 3 and
                    parts[2] in {photo.name for photo in list_photos()[:MAX_PHOTOS]})
        candidate = PROJECT_DIR.joinpath(*parts[1:])
        try:
            candidate.resolve().relative_to(PROJECT_DIR.resolve())
        except ValueError:
            return False
        return candidate.is_file()

    def end_headers(self):
        path = urlsplit(self.path).path
        if path == "/" or path.endswith((".html", ".css")):
            self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def do_GET(self):
        if not self.allowed_file():
            self.send_error(404)
            return
        path = urlsplit(self.path).path
        if path == "/christmas-tree.html":
            self.send_response(302)
            self.send_header("Location", "/")
            self.end_headers()
            return
        if path == "/photo-manifest.json":
            photos = []
            for photo in list_photos()[:MAX_PHOTOS]:
                try:
                    photos.append(photo_record(photo))
                except FileNotFoundError:
                    # A photo can disappear while someone is replacing files.
                    continue
            body = json.dumps(photos, ensure_ascii=False).encode("utf-8")
            self.send_response(200)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Cache-Control", "no-store")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)
            return
        super().do_GET()

    def do_HEAD(self):
        if not self.allowed_file():
            self.send_error(404)
            return
        super().do_HEAD()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--port", type=int, default=8765)
    args = parser.parse_args()

    photos = list_photos()
    handler = partial(PhotoHandler, directory=str(PROJECT_DIR))
    for port in range(args.port, args.port + 10):
        try:
            server = ThreadingHTTPServer(("127.0.0.1", port), handler)
            break
        except OSError as error:
            if error.errno != errno.EADDRINUSE:
                raise
    else:
        raise SystemExit("No free local port found in the next 10 ports")

    print(f"照片目录：{PHOTO_DIR}", flush=True)
    print(f"已找到 {len(photos)} 张图片；最多展示前 {MAX_PHOTOS} 张。", flush=True)
    print(f"本机访问地址：http://127.0.0.1:{port}/", flush=True)
    print("添加照片后页面会自动更新；按 Ctrl+C 停止服务。", flush=True)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()


if __name__ == "__main__":
    main()
