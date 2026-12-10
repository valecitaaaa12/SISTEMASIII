# ---------- API AVIOR · Node.js 20 ----------
FROM node:20-alpine

ENV NODE_ENV=production \
    PORT=5001

WORKDIR /app

# Dependencias de producción primero (mejor caché de capas)
COPY package*.json ./
RUN npm ci --omit=dev && npm cache clean --force

# Código de la API (incluye el esquema SQL y los scripts de inicialización)
COPY src ./src

# El contenedor no necesita privilegios de root
USER node

EXPOSE 5001

HEALTHCHECK --interval=30s --timeout=3s --start-period=20s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:5001/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

CMD ["node", "src/server.js"]
