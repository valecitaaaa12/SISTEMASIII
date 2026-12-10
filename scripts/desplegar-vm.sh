#!/usr/bin/env bash
# ============================================================
# AVIOR · Despliegue en la VM de OCI
# Lo ejecuta GitHub Actions (o una persona) dentro de la VM.
# Requiere las variables de entorno indicadas abajo.
# ============================================================
set -euo pipefail

APP_DIR="${APP_DIR:-/opt/avior}"
cd "$APP_DIR"

: "${DOCKERHUB_USERNAME:?Falta DOCKERHUB_USERNAME}"
: "${DOCKERHUB_TOKEN:?Falta DOCKERHUB_TOKEN}"
: "${POSTGRES_PASSWORD:?Falta POSTGRES_PASSWORD}"
: "${JWT_SECRET:?Falta JWT_SECRET}"
: "${ADMIN_PASSWORD:?Falta ADMIN_PASSWORD}"

IMAGE_TAG="${IMAGE_TAG:-latest}"
POSTGRES_USER="${POSTGRES_USER:-avior}"
POSTGRES_DB="${POSTGRES_DB:-avior_pagos}"
ADMIN_USERNAME="${ADMIN_USERNAME:-admin}"
ADMIN_NOMBRE="${ADMIN_NOMBRE:-Administracion AVIOR}"
SEED_DEMO="${SEED_DEMO:-false}"

echo "==> AVIOR · desplegando imágenes :$IMAGE_TAG en $APP_DIR"

cat > "$APP_DIR/.env" <<EOF
POSTGRES_USER=$POSTGRES_USER
POSTGRES_PASSWORD=$POSTGRES_PASSWORD
POSTGRES_DB=$POSTGRES_DB
JWT_SECRET=$JWT_SECRET
ADMIN_USERNAME=$ADMIN_USERNAME
ADMIN_PASSWORD=$ADMIN_PASSWORD
ADMIN_NOMBRE=$ADMIN_NOMBRE
SEED_DEMO=$SEED_DEMO
DOCKERHUB_USERNAME=$DOCKERHUB_USERNAME
IMAGE_TAG=$IMAGE_TAG
EOF
chmod 600 "$APP_DIR/.env"

echo "==> Iniciando sesión en Docker Hub como $DOCKERHUB_USERNAME"
printf '%s' "$DOCKERHUB_TOKEN" | docker login -u "$DOCKERHUB_USERNAME" --password-stdin

echo "==> Descargando imágenes publicadas"
docker compose -f docker-compose.prod.yml pull

echo "==> Levantando el stack (PostgreSQL + API + React/nginx)"
docker compose -f docker-compose.prod.yml up -d --remove-orphans

echo "==> Esperando a que el panel responda"
for intento in $(seq 1 30); do
  if curl -fsS http://127.0.0.1/api/health >/dev/null 2>&1; then
    echo "==> Panel operativo tras $intento intento(s)"
    break
  fi
  if [ "$intento" -eq 30 ]; then
    echo "!! El panel no respondió a tiempo. Últimos registros:"
    docker compose -f docker-compose.prod.yml logs --tail=80
    exit 1
  fi
  sleep 4
done

docker compose -f docker-compose.prod.yml ps
curl -fsS http://127.0.0.1/api/health || true
echo ""
echo "==> Despliegue AVIOR completado correctamente."
