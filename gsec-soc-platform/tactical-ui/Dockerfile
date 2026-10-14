# =============================================================================
# DOCKERFILE — GSEC TACTICAL UI (REACT + VITE + TAILWIND + NGINX)
# Multi-stage build optimizado para producción
# =============================================================================

# --- Etapa 1: Builder ---
FROM node:20-alpine AS builder

WORKDIR /app

# Copiar manifiestos de dependencias
COPY package.json package-lock.json ./
RUN npm ci

# Copiar código fuente y compilar SPA
COPY . .
RUN npm run build

# --- Etapa 2: Servidor Nginx Optimizado ---
FROM nginx:1.27-alpine

# Copiar configuración personalizada de Nginx
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Copiar assets estáticos compilados desde la etapa builder
COPY --from=builder /app/dist /usr/share/nginx/html

EXPOSE 80

# Healthcheck
HEALTHCHECK --interval=15s --timeout=3s --retries=3 \
  CMD wget -q --spider http://localhost/ || exit 1

CMD ["nginx", "-g", "daemon off;"]
