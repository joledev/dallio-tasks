# syntax=docker/dockerfile:1

# ─────────────────────────────────────────────────────────────────────────────
# Dallio Tasks — multi-stage build (pnpm, Node 22-alpine, Next standalone).
# Result: a small runtime image that runs `node server.js` (Next standalone) and
# can also run `prisma migrate deploy` (a separate, self-contained CLI in /migrate)
# for the pre-rollout migration Job.
# ─────────────────────────────────────────────────────────────────────────────

FROM node:22-alpine AS base
# openssl: required by the Prisma query engine at runtime.
# libc6-compat: shims a few glibc symbols some prebuilt binaries expect on musl.
RUN apk add --no-cache openssl libc6-compat
ENV PNPM_HOME=/pnpm
ENV PATH=$PNPM_HOME:$PATH
# pnpm is provisioned via corepack. Pin to the repo's pnpm (matches the host /
# lockfile) so the container doesn't pull a newer pnpm whose default supply-chain
# gate (minimumReleaseAge) rejects a freshly-published, already-reviewed lockfile.
RUN corepack enable && corepack prepare pnpm@10.32.1 --activate
WORKDIR /app

# ── deps: full install (dev + prod) against the frozen lockfile ───────────────
FROM base AS deps
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
# prisma schema is needed for the client that the postinstall/generate expects.
COPY prisma ./prisma
RUN --mount=type=cache,id=pnpm-store,target=/pnpm/store \
    pnpm install --frozen-lockfile

# ── builder: generate the Prisma client + build the Next standalone bundle ────
FROM base AS builder
COPY --from=deps /app/node_modules ./node_modules
COPY . .
# A syntactically valid but unreachable URL: Prisma/Next only need it present at
# build time (no DB connection is made while collecting page data).
ENV DATABASE_URL="postgresql://build:build@127.0.0.1:5432/build?schema=public"
ENV NEXT_TELEMETRY_DISABLED=1
ENV NODE_ENV=production
RUN pnpm exec prisma generate
RUN pnpm build

# ── migrator: a self-contained Prisma CLI for the migrate Job ─────────────────
# pnpm's symlinked store does not survive selective COPY into the lean runner, so
# we install a flat node_modules with npm here (pinned to the repo's Prisma
# version). `prisma migrate deploy` needs the CLI + the musl schema engine, which
# this install pulls in. This dir is only used by the migration Job, not the app.
FROM base AS migrator
WORKDIR /migrate
COPY prisma ./prisma
RUN npm install --no-save --omit=dev prisma@6.19.3 @prisma/client@6.19.3

# ── runner: minimal runtime image ────────────────────────────────────────────
FROM base AS runner
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=3000
ENV HOSTNAME=0.0.0.0
# Non-root runtime user.
RUN addgroup -S -g 1001 nodejs && adduser -S -u 1001 -G nodejs nextjs

# App runtime: Next standalone server + static assets + public/.
# The standalone bundle already contains a traced node_modules with @prisma/client
# and the linux-musl query engine (verified at build time).
COPY --from=builder /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

# Prisma schema + migrations (consumed by the migrate Job via /migrate).
COPY --from=builder /app/prisma ./prisma
COPY --from=migrator /migrate /migrate

USER nextjs
EXPOSE 3000

# App start. The migrate Job overrides this with:
#   sh -c "cd /migrate && pnpm exec prisma migrate deploy"
CMD ["node", "server.js"]
