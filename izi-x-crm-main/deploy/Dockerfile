# Multi-stage build for izi-x-crm
#
# This Dockerfile lives in deploy/ so all deployment-related files are grouped.
# Note: paths in COPY are relative to the build context (repo root), not this file.

# Stage 1: Build
FROM node:24-alpine AS build
WORKDIR /app

# Copy package files
COPY package.json package-lock.json* ./
RUN npm ci --legacy-peer-deps || npm install

# Copy source files
COPY . .

# Build arguments
ARG GIT_SHA
ARG BUILD_TIMESTAMP
ARG ENV_FILE
ENV GIT_SHA=${GIT_SHA}
ENV BUILD_TIMESTAMP=${BUILD_TIMESTAMP}

# Copy environment file if specified (for branch-specific builds)
# If ENV_FILE is provided, copy it to .env for Vite to use during build
# Vite will use .env, .env.local, .env.[mode], etc. automatically
RUN if [ -n "$ENV_FILE" ] && [ "$ENV_FILE" != ".env" ] && [ -f "$ENV_FILE" ]; then \
      cp "$ENV_FILE" .env && \
      echo "Using environment file: $ENV_FILE"; \
    elif [ -n "$ENV_FILE" ] && [ "$ENV_FILE" = ".env" ] && [ -f ".env" ]; then \
      echo "Using default .env file"; \
    else \
      echo "No env file specified/found; Vite will use default behavior"; \
    fi

# Run validation checks before build (fail build if unused i18n keys exist)
RUN npm run codegen && npm run type-check && npm run i18n:unused && npm run lint

# Build the application
RUN npm run build

# Stage 2: Production (nginx)
FROM nginx:alpine AS production
WORKDIR /usr/share/nginx/html

# Needed for envsubst (to inject $PORT into nginx config on Heroku)
RUN apk add --no-cache gettext

# Use our own nginx.conf (better defaults for Heroku/container runtime)
COPY deploy/nginx/nginx.conf /etc/nginx/nginx.conf

# Remove default nginx static assets
RUN rm -rf ./*

# Copy built files from build stage
COPY --from=build /app/dist ./

# Add build timestamp to ensure unique build dates for image-updater 'newest-build' strategy
RUN echo "Build timestamp: ${BUILD_TIMESTAMP:-$(date -u +%Y-%m-%dT%H:%M:%SZ)}" > /tmp/build-info.txt

# Heroku assigns a dynamic $PORT, so we render nginx config at runtime.
RUN mkdir -p /etc/nginx/templates
COPY deploy/nginx/default.conf.template /etc/nginx/templates/default.conf.template
COPY deploy/docker-entrypoint.sh /docker-entrypoint.sh
RUN chmod +x /docker-entrypoint.sh

EXPOSE 80

ENTRYPOINT ["/docker-entrypoint.sh"]


