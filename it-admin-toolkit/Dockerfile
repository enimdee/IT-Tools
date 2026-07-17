# ===== Stage 1: build =====
FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json* ./
COPY apps/web/package.json apps/web/
COPY apps/api/package.json apps/api/
COPY packages/shared/package.json packages/shared/
RUN npm ci
COPY . .
RUN npm run build

# ===== Stage 2: runtime =====
FROM node:22-alpine
# network tools ที่ backend เรียกใช้: ping, traceroute, whois, arp, ip route
RUN apk add --no-cache iputils traceroute whois net-tools iproute2
WORKDIR /app
ENV NODE_ENV=production
COPY --from=build /app/package.json ./
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/apps/api/dist ./apps/api/dist
COPY --from=build /app/apps/api/package.json ./apps/api/
COPY --from=build /app/apps/web/dist ./apps/web/dist
COPY --from=build /app/packages/shared ./packages/shared
EXPOSE 3000
CMD ["node", "apps/api/dist/index.js"]
