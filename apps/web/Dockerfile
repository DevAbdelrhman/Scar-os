FROM node:22-alpine AS build
WORKDIR /srv/scar-os
ARG API_UPSTREAM=http://api:8000
ENV API_UPSTREAM=$API_UPSTREAM
COPY package.json package-lock.json ./
COPY apps/web/package.json ./apps/web/package.json
RUN npm ci --workspace @scar-os/web --no-audit --no-fund
COPY apps/web ./apps/web
WORKDIR /srv/scar-os/apps/web
RUN npm run build

FROM node:22-alpine AS runtime
ENV NODE_ENV=production PORT=3000 HOSTNAME=0.0.0.0
WORKDIR /srv/scar-os
RUN addgroup -S app && adduser -S app -G app
COPY --from=build --chown=app:app /srv/scar-os ./
USER app
EXPOSE 3000
CMD ["npm", "run", "start", "--workspace", "@scar-os/web"]
