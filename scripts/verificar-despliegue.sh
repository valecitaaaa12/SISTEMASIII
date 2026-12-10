#!/usr/bin/env bash
# ============================================================
# AVIOR · Verificación pública del despliegue
# Uso: ./scripts/verificar-despliegue.sh 203.0.113.10
# ============================================================
set -euo pipefail

IP="${1:-${OCI_HOST:-}}"
if [ -z "$IP" ]; then
  echo "Uso: $0 <IP_PUBLICA_DE_LA_VM>"
  exit 1
fi

echo "==> Verificando panel en http://$IP"
curl -fsS -o /dev/null -w "Frontend HTTP %{http_code} en %{time_total}s\n" "http://$IP/"

echo "==> Verificando API en http://$IP/api/health"
curl -fsS "http://$IP/api/health"
echo ""

echo "==> Verificando que el logo oficial se sirve"
curl -fsS -o /dev/null -w "Logo HTTP %{http_code}\n" "http://$IP/imagenes/LogoPrincipalAVIOR.png"

echo "==> IP pública: $IP"
