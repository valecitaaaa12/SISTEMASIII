# Despliegue y operación

## 1. Arquitectura

```
Navegador
   │  HTTP :80
   ▼
nginx (contenedor frontend)
   ├── /            → archivos estáticos de React (Vite)
   ├── /imagenes/   → logo oficial de AVIOR
   └── /api/        → proxy a backend:5001
                         │
                         ▼
                  Express + JWT
                         │
                         ▼
                  PostgreSQL 16 (volumen avior_pgdata)
```

Todo corre en una VM Ubuntu de OCI mediante Docker Compose. Las imágenes se construyen en
GitHub Actions y se publican en Docker Hub; la VM solo descarga y ejecuta.

## 2. Flujo de ramas

```
dev  ──push──►  pruebas  ──►  build & push :dev  ──►  Docker Hub
main ──push──►  pruebas  ──►  build & push :latest ─►  Docker Hub
                                   │
                                   ▼
                         SSH + docker compose en OCI
                                   │
                                   ▼
                    IP pública + resultado en GitHub Actions
```

## 3. Despliegue manual de respaldo

Si GitHub Actions no está disponible, se puede desplegar desde la VM:

```bash
ssh ubuntu@IP_PUBLICA
cd /opt/avior

# Copiar docker-compose.prod.yml y .env (con los secretos)
docker compose -f docker-compose.prod.yml pull
docker compose -f docker-compose.prod.yml up -d
docker compose -f docker-compose.prod.yml ps
curl -fsS http://127.0.0.1/api/health
```

Desde el equipo local:

```bash
scp docker-compose.prod.yml ubuntu@IP_PUBLICA:/opt/avior/
scp scripts/desplegar-vm.sh ubuntu@IP_PUBLICA:/opt/avior/
ssh ubuntu@IP_PUBLICA
```

## 4. Operación diaria

```bash
# Ver estado
docker compose -f /opt/avior/docker-compose.prod.yml ps

# Ver registros de la API
docker compose -f /opt/avior/docker-compose.prod.yml logs -f backend

# Reiniciar
docker compose -f /opt/avior/docker-compose.prod.yml restart

# Actualizar a la última imagen publicada
docker compose -f /opt/avior/docker-compose.prod.yml pull
docker compose -f /opt/avior/docker-compose.prod.yml up -d
```

## 5. Respaldos

La base vive en el volumen Docker `avior-pagos_avior_pgdata`.

```bash
docker exec avior-pagos-db-1 pg_dump -U avior avior_pagos > respaldo.sql
```

Restaurar:

```bash
cat respaldo.sql | docker exec -i avior-pagos-db-1 psql -U avior -d avior_pagos
```

## 6. Seguridad

- `JWT_SECRET` debe ser largo y distinto en producción.
- `POSTGRES_PASSWORD` y `ADMIN_PASSWORD` no deben ser los de demostración.
- El puerto 5432 **no** se publica en producción.
- La API solo es accesible a través de nginx.
- Las claves (`*.pem`, `*.key`, `.env`, `terraform.tfvars`) están excluidas de Git.
- Se recomienda cambiar `Admin123!` después del primer ingreso desde **Configuración**.

## 7. Verificación del entregable

```bash
./scripts/verificar-despliegue.sh IP_PUBLICA
```

Muestra:

- Código HTTP del panel.
- Estado de la API y de la base de datos.
- Código HTTP del logo oficial.
- IP pública usada.
