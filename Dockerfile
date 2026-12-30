# ---- Build ----
FROM node:22-alpine AS build
WORKDIR /app

COPY package.json package-lock.json ./
# Schema + config must exist before `npm ci` so the postinstall
# `prisma generate` step can build the client in this cached layer.
COPY prisma ./prisma
COPY prisma7.config.ts ./
RUN npm ci

COPY . .

# Placeholder so Next.js can collect page data for auth routes at build time;
# the real DATABASE_URL is supplied at runtime (-e / compose .env).
ENV NEXT_TELEMETRY_DISABLED=1 \
    DATABASE_URL=""

RUN npm run build && npm prune --omit=dev

# ---- Runtime ----
FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000

RUN addgroup -S nodejs -g 1001 && adduser -S nextjs -u 1001

COPY --from=build --chown=nextjs:nodejs /app/package.json /app/package-lock.json ./
COPY --from=build --chown=nextjs:nodejs /app/node_modules ./node_modules
COPY --from=build --chown=nextjs:nodejs /app/generated ./generated
COPY --from=build --chown=nextjs:nodejs /app/.next ./.next
COPY --from=build --chown=nextjs:nodejs /app/public ./public
COPY --from=build --chown=nextjs:nodejs /app/next.config.mjs ./
COPY --from=build --chown=nextjs:nodejs /app/prisma ./prisma
COPY --from=build --chown=nextjs:nodejs /app/prisma7.config.ts ./
# Runtime scripts (npm run db:seed / npm run admin:promote, executed by tsx)
# plus their src/lib dependencies (seed data, prisma client wrapper).
COPY --from=build --chown=nextjs:nodejs /app/scripts ./scripts
COPY --from=build --chown=nextjs:nodejs /app/src ./src
COPY --chown=nextjs:nodejs docker-entrypoint.sh ./
RUN chmod +x /app/docker-entrypoint.sh

# Legacy JSON data and private payment proofs — mount a volume here to persist
# them across container restarts. PostgreSQL remains authoritative for catalog,
# customer accounts, sessions, and orders.
RUN mkdir -p /app/data && chown -R nextjs:nodejs /app/data
VOLUME ["/app/data"]

USER nextjs
EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD wget -qO- http://127.0.0.1:3000/api/health || exit 1

ENTRYPOINT ["./docker-entrypoint.sh"]
