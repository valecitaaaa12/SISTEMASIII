# ============================================================
# AVIOR · Configurar GitHub Secrets para el pipeline CI/CD
# Uso: .\scripts\configurar-secrets.ps1
# Requiere: gh (GitHub CLI) instalado y autenticado
# ============================================================

Write-Host ""
Write-Host "============================================================" -ForegroundColor Cyan
Write-Host "  AVIOR · Configuración de secretos en GitHub Actions" -ForegroundColor Cyan
Write-Host "============================================================" -ForegroundColor Cyan
Write-Host ""

# Verificar que gh esté instalado
if (-not (Get-Command gh -ErrorAction SilentlyContinue)) {
    Write-Host "ERROR: GitHub CLI (gh) no está instalado." -ForegroundColor Red
    Write-Host "Descárgalo desde: https://cli.github.com/" -ForegroundColor Yellow
    exit 1
}

# Verificar autenticación
$authStatus = gh auth status 2>&1
if ($LASTEXITCODE -ne 0) {
    Write-Host "No estás autenticado en GitHub CLI. Ejecuta: gh auth login" -ForegroundColor Red
    exit 1
}

$REPO = "valecitaaaa12/SISTEMASIII"
Write-Host "Repositorio: $REPO" -ForegroundColor Green
Write-Host ""

# --- DockerHub ---
Write-Host "--- Docker Hub ---" -ForegroundColor Yellow
$DOCKERHUB_USERNAME = Read-Host "Usuario de Docker Hub"
$DOCKERHUB_TOKEN    = Read-Host "Token de acceso Docker Hub (Read/Write/Delete)" -AsSecureString
$DOCKERHUB_TOKEN_PLAIN = [Runtime.InteropServices.Marshal]::PtrToStringAuto(
    [Runtime.InteropServices.Marshal]::SecureStringToBSTR($DOCKERHUB_TOKEN))

# --- Base de datos ---
Write-Host ""
Write-Host "--- Base de datos PostgreSQL (produccion) ---" -ForegroundColor Yellow
$POSTGRES_USER      = Read-Host "Usuario BD [avior]"
if (-not $POSTGRES_USER) { $POSTGRES_USER = "avior" }
$POSTGRES_DB        = Read-Host "Nombre de BD [avior_pagos]"
if (-not $POSTGRES_DB) { $POSTGRES_DB = "avior_pagos" }
$POSTGRES_PASSWORD  = Read-Host "Contraseña BD (pon algo seguro)" -AsSecureString
$POSTGRES_PASSWORD_PLAIN = [Runtime.InteropServices.Marshal]::PtrToStringAuto(
    [Runtime.InteropServices.Marshal]::SecureStringToBSTR($POSTGRES_PASSWORD))

# --- JWT y Admin ---
Write-Host ""
Write-Host "--- Seguridad de la API ---" -ForegroundColor Yellow
$JWT_SECRET = Read-Host "JWT Secret (Enter para generar automáticamente)"
if (-not $JWT_SECRET) {
    $bytes = New-Object byte[] 32
    [System.Security.Cryptography.RandomNumberGenerator]::Fill($bytes)
    $JWT_SECRET = [System.BitConverter]::ToString($bytes) -replace "-",""
    Write-Host "JWT_SECRET generado: $JWT_SECRET" -ForegroundColor Green
}
$ADMIN_USERNAME = Read-Host "Usuario admin de la app [admin]"
if (-not $ADMIN_USERNAME) { $ADMIN_USERNAME = "admin" }
$ADMIN_PASSWORD  = Read-Host "Contraseña admin de la app" -AsSecureString
$ADMIN_PASSWORD_PLAIN = [Runtime.InteropServices.Marshal]::PtrToStringAuto(
    [Runtime.InteropServices.Marshal]::SecureStringToBSTR($ADMIN_PASSWORD))

# --- OCI ---
Write-Host ""
Write-Host "--- Oracle Cloud (OCI) ---" -ForegroundColor Yellow
$OCI_HOST = Read-Host "IP publica de la VM OCI (ej: 152.67.xxx.xxx)"
$OCI_USER = Read-Host "Usuario SSH de la VM [ubuntu]"
if (-not $OCI_USER) { $OCI_USER = "ubuntu" }
$SSH_KEY_PATH = Read-Host "Ruta completa a tu llave privada SSH (.pem o id_rsa)"

if ($SSH_KEY_PATH -and (Test-Path $SSH_KEY_PATH)) {
    $OCI_SSH_KEY = Get-Content $SSH_KEY_PATH -Raw
    Write-Host "Llave SSH leida correctamente." -ForegroundColor Green
} else {
    Write-Host "No se encontró la llave SSH. El secreto OCI_SSH_KEY se omitirá." -ForegroundColor Yellow
    $OCI_SSH_KEY = ""
}

# --- Publicar secretos ---
Write-Host ""
Write-Host "Publicando secretos en GitHub..." -ForegroundColor Cyan

$secrets = @{
    DOCKERHUB_USERNAME = $DOCKERHUB_USERNAME
    DOCKERHUB_TOKEN    = $DOCKERHUB_TOKEN_PLAIN
    POSTGRES_USER      = $POSTGRES_USER
    POSTGRES_DB        = $POSTGRES_DB
    POSTGRES_PASSWORD  = $POSTGRES_PASSWORD_PLAIN
    JWT_SECRET         = $JWT_SECRET
    ADMIN_USERNAME     = $ADMIN_USERNAME
    ADMIN_PASSWORD     = $ADMIN_PASSWORD_PLAIN
    OCI_HOST           = $OCI_HOST
    OCI_USER           = $OCI_USER
}

foreach ($key in $secrets.Keys) {
    $value = $secrets[$key]
    if ($value) {
        $value | gh secret set $key --repo $REPO
        if ($LASTEXITCODE -eq 0) {
            Write-Host "  [OK] $key" -ForegroundColor Green
        } else {
            Write-Host "  [ERROR] $key" -ForegroundColor Red
        }
    }
}

if ($OCI_SSH_KEY) {
    $OCI_SSH_KEY | gh secret set OCI_SSH_KEY --repo $REPO
    if ($LASTEXITCODE -eq 0) {
        Write-Host "  [OK] OCI_SSH_KEY" -ForegroundColor Green
    } else {
        Write-Host "  [ERROR] OCI_SSH_KEY" -ForegroundColor Red
    }
}

Write-Host ""
Write-Host "============================================================" -ForegroundColor Cyan
Write-Host "  Secretos configurados en: https://github.com/$REPO/settings/secrets/actions" -ForegroundColor Cyan
Write-Host ""
Write-Host "  Siguientes pasos:" -ForegroundColor Yellow
Write-Host "  1. Instala Docker en tu VM OCI:" -ForegroundColor White
Write-Host "     ssh ${OCI_USER}@${OCI_HOST} 'bash -s' < scripts\instalar-vm.sh" -ForegroundColor Gray
Write-Host ""
Write-Host "  2. Haz push a 'dev' para probar el pipeline DEV:" -ForegroundColor White
Write-Host "     git push origin dev" -ForegroundColor Gray
Write-Host ""
Write-Host "  3. Merge a 'main' para desplegar en OCI:" -ForegroundColor White
Write-Host "     git checkout main" -ForegroundColor Gray
Write-Host "     git merge dev" -ForegroundColor Gray
Write-Host "     git push origin main" -ForegroundColor Gray
Write-Host "============================================================" -ForegroundColor Cyan
