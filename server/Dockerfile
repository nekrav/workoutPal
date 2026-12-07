# ---------------------------------------------------------------------------
# Multi-stage build for the RepBreak API.
# ---------------------------------------------------------------------------
FROM node:20-alpine AS builder
WORKDIR /app

# Install dependencies (with dev deps for the build).
COPY package*.json ./
RUN npm ci

# Build the application.
COPY . .
RUN npm run build && test -f dist/main.js && test -f dist/database/seeds/run-seed.js

# Prune to production dependencies only.
RUN npm prune --omit=dev

# ---------------------------------------------------------------------------
FROM node:20-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production

# Run as a non-root user.
RUN addgroup -S nodejs && adduser -S nestjs -G nodejs

COPY --from=builder --chown=nestjs:nodejs /app/node_modules ./node_modules
COPY --from=builder --chown=nestjs:nodejs /app/dist ./dist
COPY --from=builder --chown=nestjs:nodejs /app/package.json ./package.json

USER nestjs
EXPOSE 3000
CMD ["node", "dist/main.js"]
