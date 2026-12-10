#!/usr/bin/env bash
# ============================================================
# AVIOR · Instalación manual de Docker en una VM Ubuntu de OCI
# Uso (desde tu equipo):
#   ssh ubuntu@IP_PUBLICA 'bash -s' < scripts/instalar-vm.sh
# ============================================================
set -euo pipefail

echo "==> Actualizando paquetes"
sudo apt-get update -y
sudo apt-get install -y ca-certificates curl gnupg git

echo "==> Agregando el repositorio oficial de Docker"
sudo install -m 0755 -d /etc/apt/keyrings
curl -fsSL https://download.docker.com/linux/ubuntu/gpg |
  sudo gpg --dearmor -o /etc/apt/keyrings/docker.gpg
sudo chmod a+r /etc/apt/keyrings/docker.gpg
echo \
  "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.gpg] https://download.docker.com/linux/ubuntu $(. /etc/os-release && echo "$VERSION_CODENAME") stable" |
  sudo tee /etc/apt/sources.list.d/docker.list >/dev/null

echo "==> Instalando Docker Engine y Compose"
sudo apt-get update -y
sudo apt-get install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin

echo "==> Habilitando Docker y permisos del usuario ubuntu"
sudo systemctl enable --now docker
sudo usermod -aG docker ubuntu

echo "==> Preparando /opt/avior"
sudo mkdir -p /opt/avior
sudo chown "ubuntu:ubuntu" /opt/avior

echo "==> Versiones instaladas"
docker --version
docker compose version
echo "==> VM lista para recibir el despliegue de AVIOR."
