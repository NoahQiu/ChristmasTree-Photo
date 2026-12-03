#!/bin/sh
set -eu

if [ "$#" -ne 1 ]; then
  echo "Usage: sh scripts/generate-local-tls.sh <Mac LAN IPv4 address>" >&2
  exit 2
fi

ip_addr="$1"
python3 - "$ip_addr" <<'PY'
import ipaddress
import sys

try:
    ipaddress.IPv4Address(sys.argv[1])
except ipaddress.AddressValueError:
    raise SystemExit("Expected an IPv4 address, for example 192.168.1.10")
PY

cert_dir="${HOME}/Library/Application Support/ChristmasTree/tls"
umask 077
mkdir -p "$cert_dir"

if [ ! -f "$cert_dir/root.key" ] && [ ! -f "$cert_dir/root.crt" ]; then
  cat > "$cert_dir/root.cnf" <<'EOF'
[req]
prompt = no
distinguished_name = dn
x509_extensions = v3_ca
[dn]
CN = ChristmasTree Local CA
[v3_ca]
basicConstraints = critical,CA:TRUE
keyUsage = critical,keyCertSign,cRLSign
subjectKeyIdentifier = hash
EOF
  openssl genrsa -out "$cert_dir/root.key" 3072
  openssl req -x509 -new -sha256 -days 3650 \
    -key "$cert_dir/root.key" -out "$cert_dir/root.crt" \
    -config "$cert_dir/root.cnf" -extensions v3_ca
elif [ ! -f "$cert_dir/root.key" ] || [ ! -f "$cert_dir/root.crt" ]; then
  echo "Incomplete local CA in $cert_dir; refusing to replace it." >&2
  exit 1
fi

cat > "$cert_dir/server.ext" <<EOF
basicConstraints = critical,CA:FALSE
keyUsage = critical,digitalSignature,keyEncipherment
extendedKeyUsage = serverAuth
subjectAltName = @alt_names
[alt_names]
IP.1 = $ip_addr
EOF
openssl genrsa -out "$cert_dir/server.key" 3072
openssl req -new -sha256 -key "$cert_dir/server.key" \
  -out "$cert_dir/server.csr" -subj "/CN=$ip_addr"
openssl x509 -req -in "$cert_dir/server.csr" \
  -CA "$cert_dir/root.crt" -CAkey "$cert_dir/root.key" -CAcreateserial \
  -out "$cert_dir/server.crt" -days 365 -sha256 -extfile "$cert_dir/server.ext"
openssl x509 -in "$cert_dir/root.crt" -outform DER -out "$cert_dir/root.cer"
chmod 600 "$cert_dir/root.key" "$cert_dir/server.key"

echo "Server certificate: $cert_dir/server.crt"
echo "Server key: $cert_dir/server.key"
echo "Share and trust this public CA on each client: $cert_dir/root.cer"
