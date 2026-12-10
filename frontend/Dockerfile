# ---------- Etapa 1: compilación del frontend React (Vite) ----------
FROM node:20-alpine AS build

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .
RUN npm run build

# ---------- Etapa 2: servidor nginx con el sitio compilado ----------
FROM nginx:1.27-alpine

# Configuración propia: SPA + proxy /api + caché + seguridad
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Sitio estático (incluye /imagenes con el logo oficial de AVIOR)
COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 80

HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD wget -q -O /dev/null http://127.0.0.1/ || exit 1

CMD ["nginx", "-g", "daemon off;"]
