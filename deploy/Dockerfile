# Built on the VPS from the repo root: docker compose (deploy/docker-compose.yml) sets the context.
FROM node:24-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM node:24-alpine
WORKDIR /app
ENV NODE_ENV=production PORT=3201
COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force
COPY server ./server
COPY --from=build /app/dist ./dist
RUN mkdir -p uploads && chown node:node uploads
USER node
EXPOSE 3201
# Node 24 runs the TypeScript server directly (erasable syntax only, see tsconfig.server.json)
CMD ["node", "server/index.ts"]
