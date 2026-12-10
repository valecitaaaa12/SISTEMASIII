# Credenciales y secretos

Esta guía reúne todo lo que necesita el proyecto para publicar en Docker Hub y desplegar
en Oracle Cloud Infrastructure (OCI). Los valores reales **no se guardan en el repositorio**:
se configuran como *GitHub Secrets* y como variables locales.

---

## 1. Docker Hub

### Crear el access token

1. Entrar a <https://hub.docker.com> e iniciar sesión.
2. Ir a **Account Settings → Security → New Access Token**.
3. Nombre sugerido: `avior-github-actions`.
4. Permisos: **Read & Write**.
5. Copiar el token en el momento (solo se muestra una vez).

### Secretos que se usan

| Secreto | Ejemplo / valor |
| --- | --- |
| `DOCKERHUB_USERNAME` | `valecitaaaa12` |
| `DOCKERHUB_TOKEN` | `dckr_pat_...` |

Las imágenes publicadas quedan como:

```
<usuario>/avior-pagos-frontend:latest   (y :dev, :<sha>)
<usuario>/avior-pagos-backend:latest    (y :dev, :<sha>)
```

## 2. Oracle Cloud Infrastructure

### Opción A · Terraform desde tu equipo (recomendado)

Se necesita:

- `~/.oci/config` con `user`, `fingerprint`, `tenancy`, `region` y `key_file`.
- Una clave SSH pública (por ejemplo `~/.ssh/avior-oci.pub`).
- El OCID del compartment (se puede usar el OCID del tenancy).

Crear `terraform/terraform.tfvars` a partir de `terraform.tfvars.example` y ejecutar:

```bash
cd terraform
terraform init
terraform apply
terraform output public_ip
```

La VM se crea con Docker instalado mediante `cloud-init.yaml`.

### Opción B · VM existente

Si ya tienes una VM Ubuntu con IP pública:

```bash
# Instalar Docker en la VM (desde tu equipo)
ssh ubuntu@IP_PUBLICA 'bash -s' < scripts/instalar-vm.sh
```

### Secretos de despliegue

| Secreto | Valor |
| --- | --- |
| `OCI_HOST` | IP pública que devuelve Terraform |
| `OCI_USER` | `ubuntu` |
| `OCI_SSH_KEY` | Contenido completo de la clave privada SSH |
| `POSTGRES_USER` | `avior` |
| `POSTGRES_PASSWORD` | Contraseña larga y aleatoria |
| `POSTGRES_DB` | `avior_pagos` |
| `JWT_SECRET` | `openssl rand -hex 32` |
| `ADMIN_USERNAME` | `admin` |
| `ADMIN_PASSWORD` | Contraseña del panel |

## 3. Configurar los secretos en GitHub

Con GitHub CLI autenticado:

```bash
gh secret set DOCKERHUB_USERNAME --repo valecitaaaa12/SISTEMASIII
gh secret set DOCKERHUB_TOKEN    --repo valecitaaaa12/SISTEMASIII
gh secret set OCI_HOST           --repo valecitaaaa12/SISTEMASIII
gh secret set OCI_USER           --repo valecitaaaa12/SISTEMASIII
gh secret set OCI_SSH_KEY        --repo valecitaaaa12/SISTEMASIII < ~/.ssh/avior-oci
gh secret set POSTGRES_USER      --repo valecitaaaa12/SISTEMASIII
gh secret set POSTGRES_PASSWORD  --repo valecitaaaa12/SISTEMASIII
gh secret set POSTGRES_DB        --repo valecitaaaa12/SISTEMASIII
gh secret set JWT_SECRET         --repo valecitaaaa12/SISTEMASIII
gh secret set ADMIN_USERNAME     --repo valecitaaaa12/SISTEMASIII
gh secret set ADMIN_PASSWORD     --repo valecitaaaa12/SISTEMASIII
```

Comprobar:

```bash
gh secret list --repo valecitaaaa12/SISTEMASIII
```

## 4. Generar valores seguros

```bash
openssl rand -hex 24   # POSTGRES_PASSWORD
openssl rand -hex 32   # JWT_SECRET
```

## 5. Verificación

```bash
gh run list --repo valecitaaaa12/SISTEMASIII --limit 5
gh run watch --repo valecitaaaa12/SISTEMASIII
```

El resumen de la ejecución de `main` muestra la **IP pública**, la **URL del panel**, las
imágenes publicadas y el **resultado de la automatización**.
