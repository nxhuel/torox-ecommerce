# syntax=docker/dockerfile:1
FROM node:24-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci --legacy-peer-deps
COPY . .
RUN npm run build

FROM node:24-alpine AS production
WORKDIR /app
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/node_modules ./node_modules
EXPOSE 3001
ENV NODE_ENV=production
ENV PORT=3001
# Toda la configuración (base, mails, Envia, Mercado Pago...) llega SIEMPRE por
# variables de entorno: en local el .env de la raíz, vía docker-compose; en
# producción el dashboard de Seenode. No copiar un .env ni hardcodear valores
# acá: si queda fija, los entornos locales terminan apuntando a producción.
CMD ["node", "dist/main"]
