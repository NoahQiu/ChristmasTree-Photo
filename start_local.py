"""Run the Christmas tree locally and discover photos without editing code."""

import argparse
import errno
import ipaddress
import json
import re
import socket
import subprocess
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import quote, unquote, urlsplit


PROJECT_DIR = Path(__file__).resolve().parent
PHOTO_DIR = PROJECT_DIR / "photos"
PHOTO_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp"}
MAX_PHOTOS = 20
MUSIC_DIR = PROJECT_DIR / "music"
MUSIC_EXTENSIONS = {".mp3", ".m4a", ".aac", ".wav", ".ogg", ".flac"}
LAN_NETWORKS = (
    ipaddress.IPv4Network("10.0.0.0/8"),
    ipaddress.IPv4Network("172.16.0.0/12"),
    ipaddress.IPv4Network("192.168.0.0/16"),
)


def is_lan_ipv4(value):
    """Return True if value is a standard RFC 1918 private IPv4 address."""
    try:
        addr = ipaddress.IPv4Address(value)
    except ipaddress.AddressValueError:
        return False
    return any(addr in net for net in LAN_NETWORKS)


def detect_lan_ips():
    """Detect active LAN IPv4 addresses, prioritizing the default route IP."""
    candidates = []

    try:
        with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as sock:
            sock.connect(("192.0.2.1", 80))
            candidates.append(sock.getsockname()[0])
    except OSError:
        pass

    try:
        for info in socket.getaddrinfo(socket.gethostname(), None, socket.AF_INET):
            candidates.append(info[4][0])
    except OSError:
        pass

    for cmd in (["ifconfig"], ["ip", "-4", "addr"]):
        try:
            output = subprocess.check_output(cmd, text=True, stderr=subprocess.DEVNULL)
        except (OSError, subprocess.CalledProcessError):
            continue
        for match in re.findall(r"\binet\s+(\d+\.\d+\.\d+\.\d+)\b", output):
            candidates.append(match)
        break

    seen = set()
    result = []
    for ip in candidates:
        if ip not in seen and is_lan_ipv4(ip):
            seen.add(ip)
            result.append(ip)
    return result


def bind_http_server(bind_host, start_port, handler, max_attempts=10):
    """Bind ThreadingHTTPServer on start_port or the next available port."""
    for port in range(start_port, start_port + max_attempts):
        try:
            server = ThreadingHTTPServer((bind_host, port), handler)
            return server, port
        except OSError as error:
            if error.errno != errno.EADDRINUSE:
                raise
    raise SystemExit(f"No free port found in {start_port}-{start_port + max_attempts - 1}")


def _list_media(directory, extensions, create=False):
    if create:
        directory.mkdir(exist_ok=True)
    elif not directory.is_dir():
        return []
    return sorted(
        (path for path in directory.iterdir()
         if path.is_file() and not path.is_symlink()
         and path.suffix.lower() in extensions),
        key=lambda path: path.name.casefold(),
    )


def list_photos():
    return _list_media(PHOTO_DIR, PHOTO_EXTENSIONS, create=True)


def list_bgm():
    return _list_media(MUSIC_DIR, MUSIC_EXTENSIONS, create=False)


def photo_record(path):
    details = path.stat()
    return {
        "src": f"./photos/{quote(path.name)}?v={details.st_mtime_ns}-{details.st_size}",
        "caption": "2026 Moment",
    }


def bgm_record(path):
    details = path.stat()
    return f"./music/{quote(path.name)}?v={details.st_mtime_ns}-{details.st_size}"


class PhotoHandler(SimpleHTTPRequestHandler):
    def allowed_file(self):
        path = unquote(urlsplit(self.path).path)
        if path in ("/", "/index.html", "/christmas-tree.html", "/photo-manifest.json", "/bgm-manifest.json"):
            return True
        parts = path.split("/")
        if (not path.startswith("/") or "\\" in path or
                any(part in ("", ".", "..") or part.startswith(".") for part in parts[1:])):
            return False
        if len(parts) < 3 or parts[1] not in ("css", "js", "vendor", "photos", "music"):
            return False
        if parts[1] == "photos":
            return (len(parts) == 3 and
                    parts[2] in {photo.name for photo in list_photos()[:MAX_PHOTOS]})
        if parts[1] == "music":
            return (len(parts) == 3 and
                    parts[2] in {track.name for track in list_bgm()})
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
        if path == "/bgm-manifest.json":
            tracks = []
            for track in list_bgm():
                try:
                    tracks.append(bgm_record(track))
                except FileNotFoundError:
                    continue
            body = json.dumps(tracks, ensure_ascii=False).encode("utf-8")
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
    parser.add_argument(
        "--lan",
        action="store_true",
        help="Listen on all interfaces (0.0.0.0) for LAN HTTP viewing without camera",
    )
    parser.add_argument(
        "--host",
        help="Explicit bind address (defaults to 127.0.0.1, or 0.0.0.0 with --lan)",
    )
    args = parser.parse_args()

    bind_host = args.host or ("0.0.0.0" if args.lan else "127.0.0.1")
    photos = list_photos()
    handler = partial(PhotoHandler, directory=str(PROJECT_DIR))
    server, port = bind_http_server(bind_host, args.port, handler)

    print(f"照片目录：{PHOTO_DIR}", flush=True)
    print(f"已找到 {len(photos)} 张图片；最多展示前 {MAX_PHOTOS} 张。", flush=True)
    print(f"本机访问地址：http://127.0.0.1:{port}/", flush=True)
    if bind_host != "127.0.0.1":
        lan_ips = detect_lan_ips() if bind_host == "0.0.0.0" else [bind_host]
        if lan_ips:
            for ip in lan_ips:
                print(f"局域网访问地址（仅触屏/浏览）：http://{ip}:{port}/", flush=True)
        else:
            print(f"已监听 {bind_host}:{port}，请使用本机局域网 IP 访问。", flush=True)
        print("提示：手机/iPad 如需使用摄像头手势，请改用 python3 serve_https.py。", flush=True)
    print("添加照片后页面会自动更新；按 Ctrl+C 停止服务。", flush=True)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()


if __name__ == "__main__":
    main()
