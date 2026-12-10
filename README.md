# AVIOR · Control de pagos a instructores

Sistema full stack para registrar las horas de instrucción, calcular automáticamente los
montos según la tarifa de cada instructor, controlar los pagos realizados y generar
reportes y comprobantes internos de **AVIOR CORPORATION S.R.L.**

Toda la interfaz usa el logo oficial y la paleta de la marca: **`#880016`**, negro y blanco.

> **Demo en vivo en OCI:** <http://163.176.150.41>
>
> Usuario: `admin` · Contraseña: `Admin123!`

| Recurso | Valor |
| --- | --- |
| IP pública | `163.176.150.41` |
| Panel | <http://163.176.150.41> |
| Salud de la API | <http://163.176.150.41/api/health> |
| Región OCI | `sa-saopaulo-1` |
| Shape | `VM.Standard.E5.Flex` · 1 OCPU / 4 GB |
| Imágenes | `tinivalda/avior-pagos-frontend` · `tinivalda/avior-pagos-backend` |
| Docker Hub | <https://hub.docker.com/u/tinivalda> |

---

## 1. Stack

| Capa | Tecnología |
| --- | --- |
| Frontend | React 18 + Vite (SPA) |
| Servidor web | nginx (sirve la SPA y hace proxy de `/api`) |
| Backend | Node.js 20 + Express |
| Base de datos | PostgreSQL 16 |
| Autenticación | JWT + bcrypt |
| Contenedores | Docker + Docker Compose |
| Registro de imágenes | Docker Hub |
| CI/CD | GitHub Actions (ramas `dev` y `main`) |
| Nube | Oracle Cloud Infrastructure (OCI) |
| Infraestructura | Terraform |

## 2. Funcionalidades

- **Resumen general:** total por pagar, pagado del mes, instructores activos, horas del mes,
  gráfico de los últimos 6 meses y próximo corte.
- **Instructores:** alta, edición, activación/desactivación, tarifa por hora, datos de
  contacto y cuenta bancaria.
- **Clases:** registro con fecha, materia, horas y observación. El monto se calcula con la
  tarifa vigente y queda congelado en el registro.
- **Pagos:** selección de clases pendientes por instructor, registro del pago, anulación,
  comprobante imprimible con el logo.
- **Reportes:** resumen mensual por instructor, exportación CSV y versión imprimible.
- **Configuración:** día de corte, avisos, cambio de contraseña y estado de la API/BD.

## 3. Estructura del repositorio

```
.
├── backend/                 API Express + PostgreSQL + tests
│   ├── src/
│   ├── tests/
│   └── Dockerfile
├── frontend/                React + Vite + tests + nginx
│   ├── public/imagenes/     Logo oficial e isotipo de AVIOR
│   ├── src/
│   └── Dockerfile
├── docker-compose.yml       Stack completo local (build)
├── docker-compose.prod.yml  Stack de producción (imágenes de Docker Hub)
├── terraform/               VCN + VM Ubuntu en OCI
├── scripts/                 Instalación de VM, despliegue y verificación
├── .github/workflows/       dev.yml y main.yml
└── docs/                    Guías de credenciales y despliegue
```

## 4. Ejecución local

Requisitos: Node.js 20+, Docker Desktop y Docker Compose.

```bash
# 1. Dependencias
npm run install:all

# 2. Pruebas automatizadas
npm run test

# 3. Levantar todo con Docker
docker compose up -d --build

# 4. Abrir el panel
#    http://localhost:8080
#    Usuario: admin
#    Contraseña: Admin123!
```

Para detener el stack: `docker compose down`.
Para borrar también la base de datos: `docker compose down -v`.

> La primera vez se cargan datos de demostración (5 instructores, clases y pagos).
> Se desactivan con `SEED_DEMO=false`.

## 5. Pruebas automatizadas

```bash
npm --prefix backend test    # 8 pruebas de reglas de negocio
npm --prefix frontend test   # 4 pruebas de interfaz y formato
npm --prefix frontend run build
```

Los workflows ejecutan exactamente estos comandos en cada push.

## 6. Pipeline de GitHub Actions

| Rama | Workflow | Qué hace |
| --- | --- | --- |
| `dev` | `.github/workflows/dev.yml` | Instala, prueba, compila y publica las imágenes con tag `:dev` y `:<sha>` en Docker Hub. |
| `main` | `.github/workflows/main.yml` | Prueba, publica `:latest` + `:<sha>`, copia el compose a la VM de OCI, despliega con Docker Compose, verifica el panel por Internet y publica la **IP pública** y el **resultado** en el resumen del workflow. |

El pipeline está protegido: si los secretos de Docker Hub u OCI todavía no existen, los
trabajos de publicación/despliegue se omiten sin romper la rama.

### Secretos requeridos

| Secreto | Descripción |
| --- | --- |
| `DOCKERHUB_USERNAME` | Usuario de Docker Hub. |
| `DOCKERHUB_TOKEN` | Access token de Docker Hub con Read & Write. |
| `OCI_HOST` | IP pública de la VM (la entrega Terraform). |
| `OCI_USER` | Usuario SSH de la VM (`ubuntu`). |
| `OCI_SSH_KEY` | Clave privada SSH (contenido completo). |
| `POSTGRES_PASSWORD` | Contraseña de PostgreSQL en producción. |
| `POSTGRES_USER` | Usuario de PostgreSQL (`avior`). |
| `POSTGRES_DB` | Nombre de la base (`avior_pagos`). |
| `JWT_SECRET` | Secreto largo y aleatorio para firmar sesiones. |
| `ADMIN_USERNAME` | Usuario administrador (`admin`). |
| `ADMIN_PASSWORD` | Contraseña del administrador. |

La guía paso a paso está en [`docs/CREDENCIALES.md`](docs/CREDENCIALES.md) y el runbook de
despliegue en [`docs/DESPLIEGUE.md`](docs/DESPLIEGUE.md).

## 7. Infraestructura en OCI con Terraform

```bash
cd terraform
cp terraform.tfvars.example terraform.tfvars   # completar datos
terraform init
terraform plan
terraform apply
terraform output public_ip
```

Terraform crea:

- VCN `10.0.0.0/16` y subnet pública `10.0.1.0/24`.
- Internet Gateway, tabla de rutas y security list (22, 80, 443, ICMP).
- VM Ubuntu 24.04 con IP pública.
- Cloud-init que instala Docker Engine y Docker Compose plugin, y crea `/opt/avior`.

## 8. Estado del despliegue

- [x] Aplicación full stack terminada y probada.
- [x] Imágenes Docker construidas y verificadas localmente.
- [x] Compose local y de producción.
- [x] Workflows `dev` y `main`.
- [x] Terraform y scripts de VM.
- [x] Repositorio publicado en GitHub (`main` y `dev`).
- [x] VM creada en OCI y aplicación desplegada.
- [x] IP pública verificada: `163.176.150.41`.
- [x] Imágenes publicadas en Docker Hub (`:latest`, `:dev` y `:<sha>`).
- [x] Pipeline `main` completo en verde: pruebas, publicación y despliegue desde Docker Hub.
- [x] Despliegue final desde las imágenes de Docker Hub vía GitHub Actions verificado en la VM.

### Resultado de la automatización

| Paso | Resultado |
| --- | --- |
| Pruebas automatizadas (backend + frontend) | ✅ |
| Compilación del frontend React | ✅ |
| Publicación en Docker Hub | ✅ |
| Despliegue en la VM de OCI por SSH + Compose | ✅ |
| Verificación del panel por Internet | ✅ HTTP 200 |
| API y base de datos | ✅ `ok` / `ok` |

---

AVIOR CORPORATION S.R.L. · Escuela de Aviación · Sucre, Bolivia.
