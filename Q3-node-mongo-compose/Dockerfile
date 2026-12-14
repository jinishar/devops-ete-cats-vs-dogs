# Q3 - Dockerfile for the Node.js application
FROM node:22-alpine

WORKDIR /app

# install only production dependencies (cached layer)
COPY package*.json ./
RUN npm ci --omit=dev

# copy the application source
COPY src ./src

ENV NODE_ENV=production \
    PORT=3000

EXPOSE 3000
USER node

HEALTHCHECK --interval=15s --timeout=3s CMD wget -qO- http://localhost:3000/health || exit 1

CMD ["node", "src/server.js"]
