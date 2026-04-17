# Stage 1: Install dependencies
FROM node:20-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
# Skip postinstall because we deleted the prisma folder
RUN npm install --ignore-scripts

# Stage 2: Build the application
FROM node:20-alpine AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
# Explicitly copy key files that affect routing BEFORE the bulk copy.
# This ensures Docker cache is busted when these files change.
COPY middleware.js auth.js ./
COPY . .


# Environment variables needed for build time
ARG NEXT_PUBLIC_API_BASE_URL=https://gradvaly.com/api/v1
ARG NEXT_PUBLIC_GITHUB_ID
ENV NEXT_PUBLIC_API_BASE_URL=${NEXT_PUBLIC_API_BASE_URL}
ENV NEXT_PUBLIC_GITHUB_ID=${NEXT_PUBLIC_GITHUB_ID}
ENV NEXT_TELEMETRY_DISABLED=1
ENV NODE_OPTIONS="--max-old-space-size=4096"

# Disable prisma generate since we deleted it
ENV PRISMA_SKIP_POSTINSTALL_GENERATE=1

RUN npm run build > /tmp/build.log 2>&1; \
    BUILD_EXIT=$?; \
    if [ $BUILD_EXIT -ne 0 ]; then \
    echo "========== BUILD FAILED — FULL LOG =========="; \
    cat /tmp/build.log; \
    exit 1; \
    fi


# Stage 3: Production server
FROM node:20-alpine AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1

# Copy necessary files for standalone mode
COPY --from=builder /app/public ./public
COPY --from=builder /app/.next/standalone ./
COPY --from=builder /app/.next/static ./.next/static

EXPOSE 3000

CMD ["node", "server.js"]

