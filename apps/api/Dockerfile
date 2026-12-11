# DriveX API — production image (build context: repository root)
#   docker build -f apps/api/Dockerfile -t drivex-api .

FROM node:20-alpine AS builder
WORKDIR /app

RUN corepack enable

# Install the full workspace first for better layer caching.
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml tsconfig.base.json ./
COPY apps/api/package.json apps/api/package.json
COPY apps/web/package.json apps/web/package.json
COPY packages/shared/package.json packages/shared/package.json
RUN pnpm install --frozen-lockfile

# Copy sources (prototype excluded via .dockerignore) and build.
COPY apps/api ./apps/api
COPY packages/shared ./packages/shared
RUN pnpm --filter @drivex/api run prisma:generate \
 && pnpm --filter @drivex/shared build \
 && pnpm --filter @drivex/api build

FROM node:20-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=3000

RUN apk add --no-cache wget \
 && corepack enable \
 && corepack prepare pnpm@9.15.9 --activate

# Copy the built workspace. Pruning devDependencies / switching to
# `pnpm deploy` is a follow-up optimization once image builds run in CI.
COPY --from=builder /app ./

WORKDIR /app/apps/api
EXPOSE 3000

HEALTHCHECK --interval=15s --timeout=5s --retries=5 \
  CMD wget -qO- http://127.0.0.1:3000/api/v1/health || exit 1

CMD ["node", "dist/main.js"]
