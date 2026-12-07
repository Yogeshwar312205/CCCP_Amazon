FROM node:22-alpine AS base

WORKDIR /app

# Update Alpine OS packages
RUN apk upgrade --no-cache

# Use updated npm during image build
RUN npm install -g npm@12.2.0

# Install production dependencies
# --ignore-scripts prevents arbitrary code execution during install
COPY package*.json ./
RUN npm ci --omit=dev --ignore-scripts

# npm is only required during image build, not application runtime
RUN rm -rf /usr/local/lib/node_modules/npm \
    /usr/local/bin/npm \
    /usr/local/bin/npx

# Copy application files (excludes sensitive files via .dockerignore)
COPY . .

# Create non-root user and set up runtime directories
RUN addgroup -g 1001 -S nodejs && \
    adduser -S nodejs -u 1001 -G nodejs && \
    mkdir -p uploads logs && \
    chown -R nodejs:nodejs /app

# Switch to non-root user
USER nodejs

ENV NODE_ENV=production
ENV PORT=5000

EXPOSE 5000

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD wget --no-verbose --tries=1 --spider http://localhost:5000/api/v1/health || exit 1

CMD ["node", "server.js"]