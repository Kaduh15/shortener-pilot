# Interface web do encurtador (Issue #3).
# Build estático do Vite servido por nginx, com proxy /api para o serviço `api`.
FROM node:20-alpine AS build

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .
# Mesma origem em produção: a base da API fica vazia e o nginx encaminha /api.
ENV VITE_API_BASE_URL=""
RUN npm run build

FROM nginx:1.27-alpine

COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 80
