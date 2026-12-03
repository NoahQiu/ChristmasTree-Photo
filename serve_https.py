"""Serve this project over HTTPS for devices on the local network."""

import argparse
import ssl
from functools import partial
from http.server import ThreadingHTTPServer
from pathlib import Path

from start_local import PhotoHandler


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--host", required=True, help="Local network IP address to listen on")
    parser.add_argument("--port", type=int, default=8765)
    parser.add_argument("--cert", type=Path, required=True, help="Server certificate")
    parser.add_argument("--key", type=Path, required=True, help="Server private key")
    args = parser.parse_args()

    project_dir = Path(__file__).resolve().parent
    handler = partial(PhotoHandler, directory=str(project_dir))
    server = ThreadingHTTPServer((args.host, args.port), handler)

    context = ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER)
    context.minimum_version = ssl.TLSVersion.TLSv1_2
    context.load_cert_chain(args.cert, args.key)
    server.socket = context.wrap_socket(server.socket, server_side=True)

    print(f"Serving {project_dir} at https://{args.host}:{args.port}/", flush=True)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()


if __name__ == "__main__":
    main()
