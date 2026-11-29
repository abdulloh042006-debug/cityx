FROM node:20-alpine AS build

WORKDIR /app/apps/web
COPY apps/web/package.json ./
RUN npm install --no-audit --no-fund
COPY apps/web/ ./
ARG VITE_API_BASE_URL=http://localhost:8080
ENV VITE_API_BASE_URL=${VITE_API_BASE_URL}
RUN npm run build

FROM node:20-alpine

WORKDIR /app
ENV NODE_ENV=production
ENV PORT=3000
COPY --from=build /app/apps/web/dist ./dist
COPY apps/web/server.cjs ./server.cjs
EXPOSE 3000
CMD ["node", "server.cjs"]
