"""Serve this project over HTTPS for devices on the local network."""

import argparse
import os
import re
import shutil
import ssl
import subprocess
import sys
from functools import partial
from pathlib import Path

from start_local import (
    MAX_PHOTOS,
    PHOTO_DIR,
    PhotoHandler,
    bind_http_server,
    detect_lan_ips,
    list_photos,
)


def default_tls_dir():
    """Return the per-user TLS certificate directory for the current OS."""
    if sys.platform == "darwin":
        return Path.home() / "Library" / "Application Support" / "ChristmasTree" / "tls"
    if os.name == "nt":
        base = Path(os.environ.get("LOCALAPPDATA") or (Path.home() / "AppData" / "Local"))
        return base / "ChristmasTree" / "tls"
    base = Path(os.environ.get("XDG_DATA_HOME") or (Path.home() / ".local" / "share"))
    return base / "ChristmasTree" / "tls"


def _run_openssl(args):
    subprocess.run(
        ["openssl", *args],
        check=True,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.PIPE,
        text=True,
    )


def _restrict_key_permissions(path):
    if os.name == "posix" and path.exists():
        os.chmod(path, 0o600)


def cert_covers_ips(cert_path, ips):
    """Return True if cert_path is valid for >=24h and lists all ips in its SAN."""
    if not cert_path.is_file():
        return False
    check_valid = subprocess.run(
        ["openssl", "x509", "-in", str(cert_path), "-noout", "-checkend", "86400"],
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )
    if check_valid.returncode != 0:
        return False
    text = subprocess.check_output(
        ["openssl", "x509", "-in", str(cert_path), "-noout", "-text"],
        text=True,
        stderr=subprocess.DEVNULL,
    )
    covered = set(re.findall(r"IP Address:(\d+\.\d+\.\d+\.\d+)", text))
    return set(ips).issubset(covered)


def ensure_tls_certs(tls_dir, target_ips):
    """Create or renew local CA/server TLS certificates covering target_ips."""
    if not shutil.which("openssl"):
        raise SystemExit(
            "未检测到 openssl 命令，无法自动生成局域网 HTTPS 证书。\n"
            "请先安装 OpenSSL（Windows 可安装 Git for Windows 并使用 Git Bash），"
            "或使用 --cert 与 --key 手动指定证书；\n"
            "如果仅需手机/平板触屏浏览（不用摄像头手势），可直接运行：python3 start_local.py --lan"
        )

    tls_dir.mkdir(parents=True, exist_ok=True)
    if os.name == "posix":
        os.chmod(tls_dir, 0o700)

    root_key = tls_dir / "root.key"
    root_crt = tls_dir / "root.crt"
    root_cer = tls_dir / "root.cer"
    root_cnf = tls_dir / "root.cnf"
    server_key = tls_dir / "server.key"
    server_csr = tls_dir / "server.csr"
    server_crt = tls_dir / "server.crt"
    server_ext = tls_dir / "server.ext"

    if not root_key.exists() and not root_crt.exists():
        root_cnf.write_text(
            "[req]\n"
            "prompt = no\n"
            "distinguished_name = dn\n"
            "x509_extensions = v3_ca\n"
            "[dn]\n"
            "CN = ChristmasTree Local CA\n"
            "[v3_ca]\n"
            "basicConstraints = critical,CA:TRUE\n"
            "keyUsage = critical,keyCertSign,cRLSign\n"
            "subjectKeyIdentifier = hash\n",
            encoding="utf-8",
        )
        _run_openssl(["genrsa", "-out", str(root_key), "3072"])
        _run_openssl([
            "req", "-x509", "-new", "-sha256", "-days", "3650",
            "-key", str(root_key), "-out", str(root_crt),
            "-config", str(root_cnf), "-extensions", "v3_ca",
        ])
        _restrict_key_permissions(root_key)
    elif not root_key.exists() or not root_crt.exists():
        raise SystemExit(f"Incomplete local CA in {tls_dir}; refusing to replace it.")

    if not root_cer.exists():
        _run_openssl([
            "x509", "-in", str(root_crt), "-outform", "DER", "-out", str(root_cer),
        ])

    if not server_key.exists() or not cert_covers_ips(server_crt, target_ips):
        primary_ip = target_ips[0]
        alt_lines = "\n".join(f"IP.{idx} = {ip}" for idx, ip in enumerate(target_ips, start=1))
        server_ext.write_text(
            "basicConstraints = critical,CA:FALSE\n"
            "keyUsage = critical,digitalSignature,keyEncipherment\n"
            "extendedKeyUsage = serverAuth\n"
            "subjectAltName = @alt_names\n"
            "[alt_names]\n"
            f"{alt_lines}\n",
            encoding="utf-8",
        )
        _run_openssl(["genrsa", "-out", str(server_key), "3072"])
        _run_openssl([
            "req", "-new", "-sha256", "-key", str(server_key),
            "-out", str(server_csr), "-subj", f"/CN={primary_ip}",
        ])
        _run_openssl([
            "x509", "-req", "-in", str(server_csr),
            "-CA", str(root_crt), "-CAkey", str(root_key), "-CAcreateserial",
            "-out", str(server_crt), "-days", "365", "-sha256",
            "-extfile", str(server_ext),
        ])
        _restrict_key_permissions(server_key)
        print(f"已自动生成/更新服务端证书，覆盖 IP：{', '.join(target_ips)}", flush=True)

    return server_crt, server_key, root_cer


def trust_local_ca(root_crt):
    """Install and trust the local CA in the current user's OS certificate store."""
    if not root_crt.is_file():
        return
    if sys.platform == "darwin":
        keychain = str(Path.home() / "Library" / "Keychains" / "login.keychain-db")
        exists = subprocess.run(
            ["security", "find-certificate", "-c", "ChristmasTree Local CA", keychain],
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
        )
        if exists.returncode == 0:
            print("本机钥匙串已信任本地根证书 ChristmasTree Local CA。", flush=True)
            return
        print("正在将本地根证书导入 macOS 登录钥匙串（如弹出授权框请确认）...", flush=True)
        subprocess.run(
            ["security", "add-trusted-cert", "-r", "trustRoot", "-k", keychain, str(root_crt)],
            check=True,
        )
        print("已在本机信任本地根证书，本机浏览器访问 HTTPS 将不再提示不安全。", flush=True)
    elif os.name == "nt":
        print("正在将本地根证书导入当前 Windows 用户的受信任根证书颁发机构（如弹出确认框请点“是”）...", flush=True)
        subprocess.run(["certutil", "-user", "-addstore", "Root", str(root_crt)], check=True)
        print("已在本机信任本地根证书，本机浏览器访问 HTTPS 将不再提示不安全。", flush=True)
    else:
        print(f"当前系统请手动导入并信任根证书：{root_crt}", flush=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--host",
        help="Address to listen on (defaults to 0.0.0.0 for all local interfaces)",
    )
    parser.add_argument("--port", type=int, default=8765)
    parser.add_argument("--cert", type=Path, help="Server certificate (optional)")
    parser.add_argument("--key", type=Path, help="Server private key (optional)")
    parser.add_argument(
        "--trust",
        action="store_true",
        help="Install and trust the local CA on this computer (macOS / Windows)",
    )
    args = parser.parse_args()

    if bool(args.cert) != bool(args.key):
        raise SystemExit("--cert and --key must be provided together.")

    bind_host = args.host or "0.0.0.0"
    lan_ips = detect_lan_ips() if bind_host == "0.0.0.0" else [bind_host]
    cert_ips = list(dict.fromkeys([*lan_ips, "127.0.0.1"]))

    root_cer = None
    if args.cert and args.key:
        cert_path, key_path = args.cert, args.key
    else:
        tls_dir = default_tls_dir()
        cert_path, key_path, root_cer = ensure_tls_certs(tls_dir, cert_ips)
        if args.trust:
            trust_local_ca(tls_dir / "root.crt")

    project_dir = Path(__file__).resolve().parent
    photos = list_photos()
    handler = partial(PhotoHandler, directory=str(project_dir))
    server, port = bind_http_server(bind_host, args.port, handler)

    context = ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER)
    context.minimum_version = ssl.TLSVersion.TLSv1_2
    context.load_cert_chain(cert_path, key_path)
    server.socket = context.wrap_socket(server.socket, server_side=True)

    print(f"照片目录：{PHOTO_DIR}", flush=True)
    print(f"已找到 {len(photos)} 张图片；最多展示前 {MAX_PHOTOS} 张。", flush=True)
    print(f"本机访问地址：https://127.0.0.1:{port}/", flush=True)
    if lan_ips:
        for ip in lan_ips:
            print(f"局域网访问地址：https://{ip}:{port}/", flush=True)
    else:
        print(f"服务已启动：https://{bind_host}:{port}/", flush=True)
    if root_cer is not None:
        print(f"新设备首次使用请安装并信任根证书：{root_cer}", flush=True)
        if not args.trust:
            print("提示：若本机浏览器打开 https:// 提示不安全，可加 --trust 参数运行一次，或本机直接用 python3 start_local.py。", flush=True)
    print("若其他设备无法连接，请检查系统防火墙是否放行该端口；按 Ctrl+C 停止服务。", flush=True)

    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()


if __name__ == "__main__":
    main()
