# syntax=docker/dockerfile:1
# MineNet frontend (Next.js 16, standalone server).
#
#   docker build -t minenet-frontend \
#     --build-arg NEXT_PUBLIC_SUBGRAPH_URL=https://api.studio.thegraph.com/query/1765178/mine-net/v0.0.1 \
#     --build-arg NEXT_PUBLIC_API_URL=http://localhost:4000/api/v1 \
#     --build-arg NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID=... .
#   docker run -p 8000:8000 minenet-frontend
#
# NEXT_PUBLIC_* values are compiled into the browser bundle, so they are build
# arguments: rebuild the image after changing them.

FROM node:22-alpine AS deps
WORKDIR /app
# The lock file is written by npm 11; npm 10 (bundled with node:22) reads it differently.
RUN npm install -g npm@11.9.0
COPY package.json package-lock.json ./
# Cache downloads between builds; retry slow fetches instead of giving up.
RUN --mount=type=cache,target=/root/.npm npm ci --no-audit --no-fund --fetch-retries=5 --fetch-retry-maxtimeout=120000

FROM node:22-alpine AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
ARG NEXT_PUBLIC_SUBGRAPH_URL=""
ARG NEXT_PUBLIC_API_URL=""
ARG NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID=""
ENV NEXT_PUBLIC_SUBGRAPH_URL=$NEXT_PUBLIC_SUBGRAPH_URL \
    NEXT_PUBLIC_API_URL=$NEXT_PUBLIC_API_URL \
    NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID=$NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID \
    NEXT_TELEMETRY_DISABLED=1
RUN npm run build

FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=8000 \
    HOSTNAME=0.0.0.0
RUN addgroup -S nodejs -g 1001 && adduser -S nextjs -u 1001 -G nodejs
COPY --from=builder /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static
USER nextjs
EXPOSE 8000
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD wget -qO- http://127.0.0.1:8000/ >/dev/null || exit 1
CMD ["node", "server.js"]
