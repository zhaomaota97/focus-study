# ---------- build ----------
FROM node:22-alpine AS build
WORKDIR /app
RUN corepack enable
COPY package.json pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile
COPY . .
# Logto config inlined at build time (override via --build-arg); defaults to prod tenant.
ARG NEXT_PUBLIC_LOGTO_ENDPOINT=https://auth.focus.beer/
ARG NEXT_PUBLIC_LOGTO_APP_ID=p0oq24gffl7fbe2t9e61s
ENV NEXT_PUBLIC_LOGTO_ENDPOINT=$NEXT_PUBLIC_LOGTO_ENDPOINT \
    NEXT_PUBLIC_LOGTO_APP_ID=$NEXT_PUBLIC_LOGTO_APP_ID
RUN pnpm build

# ---------- runtime（最小化：只放 standalone 产物） ----------
FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=3000
ENV HOSTNAME=0.0.0.0
# standalone 自带精简 node_modules 与 server.js
COPY --from=build /app/public ./public
COPY --from=build /app/.next/standalone ./
COPY --from=build /app/.next/static ./.next/static
EXPOSE 3000
CMD ["node", "server.js"]
