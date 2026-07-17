# Multi-stage Next.js standalone production image.
FROM node:22-alpine AS dependencies
WORKDIR /app
COPY package.json package-lock.json ./
COPY frontend/package.json ./frontend/package.json
RUN npm ci --no-fund --no-audit

FROM node:22-alpine AS builder
WORKDIR /app
ARG BACKEND_INTERNAL_URL=http://backend:8000
ARG API_INTERNAL_URL=http://backend:8000/api
ARG SITE_URL=http://localhost:3000
ARG CONTACT_EMAIL=concierge@example.com
ARG CONTACT_PHONE=+0000000000
ENV NEXT_TELEMETRY_DISABLED=1 \
    BACKEND_INTERNAL_URL=${BACKEND_INTERNAL_URL} \
    API_INTERNAL_URL=${API_INTERNAL_URL} \
    SITE_URL=${SITE_URL} \
    CONTACT_EMAIL=${CONTACT_EMAIL} \
    CONTACT_PHONE=${CONTACT_PHONE} \
    NEXT_PUBLIC_API_URL=/api
COPY --from=dependencies /app/node_modules ./node_modules
COPY package.json package-lock.json ./
COPY frontend ./frontend
RUN npm run build --workspace=daou-motors-frontend

FROM node:22-alpine AS runtime
WORKDIR /app
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    HOSTNAME=0.0.0.0 \
    PORT=3000
RUN addgroup -S app && adduser -S app -G app
COPY --from=builder --chown=app:app /app/frontend/.next/standalone ./
COPY --from=builder --chown=app:app /app/frontend/.next/static ./frontend/.next/static
COPY --from=builder --chown=app:app /app/frontend/public ./frontend/public
USER app
EXPOSE 3000
WORKDIR /app/frontend
CMD ["node", "server.js"]
