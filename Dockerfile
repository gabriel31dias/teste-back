FROM node:18-alpine

WORKDIR /app

RUN apk add --no-cache dumb-init

COPY package*.json ./

RUN npm ci

COPY . .

RUN npm run build

RUN npm ci --omit=dev

RUN addgroup -g 1001 -S nodejs
RUN adduser -S nodeuser -u 1001

RUN mkdir -p logs && chown -R nodeuser:nodejs logs

USER nodeuser

EXPOSE 3000

CMD ["dumb-init", "node", "dist/index.js"]